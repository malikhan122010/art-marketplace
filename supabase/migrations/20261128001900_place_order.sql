-- =============================================================================
-- Stage 10b · Placing an order and the test online payment
--
-- place_order(order, method) – the ONLY way to create orders. It ignores any
--   price sent by the browser: it reads each piece from the database, checks
--   it's on sale and in stock, groups pieces by artist (one order each),
--   charges shipping once per artist (highest fee, D42), applies the Cash on
--   Delivery rules (every piece allows it, each parcel ≤ the limit, D43),
--   snapshots the commission rate, and holds the stock.
--   Cash on Delivery → orders are "placed". Online → "awaiting payment" for
--   30 minutes (stock is given back if not paid).
-- test_pay(checkout, success) – the pretend payment screen (D40). The real
--   gateway will replace it and call the same "mark paid" step.
-- =============================================================================

create function public.place_order(p_order jsonb, p_method text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  method public.payment_method;
  settings public.platform_settings;
  item jsonb;
  art record;
  qty int;
  checkout_id uuid;
  order_id uuid;
  items_total int := 0;
  shipping_total int := 0;
  g record;
  n int := 0;
begin
  if me is null then
    raise exception 'Please log in to place an order.' using errcode = '28000';
  end if;
  if p_method not in ('cod', 'online') then
    raise exception 'Please choose how to pay.' using errcode = '22023';
  end if;
  method := p_method::public.payment_method;
  perform private.release_expired_checkouts();
  select * into settings from public.platform_settings where id = 1;

  if jsonb_typeof(p_order -> 'items') <> 'array' or jsonb_array_length(p_order -> 'items') not between 1 and 30 then
    raise exception 'Your bag is empty.' using errcode = '22023';
  end if;

  -- 1 · read and lock each piece; check it's on sale and in stock
  create temp table _lines (artwork_id uuid, artist_id uuid, slug text, title text, kind public.artwork_kind,
    image_src text, mat public.mat_tone, price int, qty int, shipping int, cod boolean) on commit drop;
  for item in select * from jsonb_array_elements(p_order -> 'items') loop
    qty := greatest(1, least(100, coalesce((item ->> 'qty')::int, 1)));
    select a.id, a.artist_id, a.slug, a.title, a.kind, a.price_pkr, a.quantity, a.shipping_fee_pkr, a.cod_available,
           a.status, a.mat, p.user_id as owner, p.verification_status,
           (select i.src from public.artwork_images i where i.artwork_id = a.id order by i.sort_order limit 1) as image_src
      into art
      from public.artworks a join public.artist_profiles p on p.id = a.artist_id
      where a.slug = item ->> 'slug'
      for update of a;
    if art.id is null or art.status <> 'published' or art.verification_status <> 'approved' then
      raise exception '“%” is no longer available.', coalesce(art.title, item ->> 'slug') using errcode = 'OR001';
    end if;
    if art.owner = me then
      raise exception 'You can''t buy your own artwork (“%”).', art.title using errcode = 'OR002';
    end if;
    if art.kind = 'original' then qty := 1; end if;
    if exists (select 1 from _lines l where l.artwork_id = art.id) then
      raise exception '“%” is in your bag twice.', art.title using errcode = '22023';
    end if;
    if qty > art.quantity then
      raise exception 'Only % left of “%”.', art.quantity, art.title using errcode = 'OR003';
    end if;
    insert into _lines values (art.id, art.artist_id, art.slug, art.title, art.kind, art.image_src, art.mat,
                               art.price_pkr, qty, art.shipping_fee_pkr, art.cod_available);
  end loop;

  -- 2 · Cash on Delivery rules (per artist parcel)
  if method = 'cod' then
    if exists (select 1 from _lines where not cod) then
      raise exception 'One of the pieces can only be paid online.' using errcode = 'OR004';
    end if;
    if exists (
      select 1 from _lines group by artist_id
      having sum(price * qty) + max(shipping) > settings.cod_max_pkr
    ) then
      raise exception 'A parcel is over the Cash on Delivery limit; please pay online.' using errcode = 'OR005';
    end if;
  end if;

  -- 3 · the checkout
  select coalesce(sum(price * qty), 0) into items_total from _lines;
  select coalesce(sum(s), 0) into shipping_total from (select max(shipping) s from _lines group by artist_id) x;
  insert into public.checkouts (buyer_id, payment_method, payment_status, items_total, shipping_total, grand_total,
                                ship_name, ship_phone, ship_city, ship_address, ship_notes, expires_at)
  values (me, method, case when method = 'cod' then 'not_needed' else 'awaiting' end::public.payment_status,
          items_total, shipping_total, items_total + shipping_total,
          trim(p_order ->> 'ship_name'), p_order ->> 'ship_phone', trim(p_order ->> 'ship_city'),
          trim(p_order ->> 'ship_address'), nullif(trim(coalesce(p_order ->> 'ship_notes', '')), ''),
          case when method = 'online' then now() + interval '30 minutes' end)
  returning id into checkout_id;

  -- 4 · one order per artist
  for g in
    select artist_id, sum(price * qty)::int as subtotal, max(shipping)::int as shipping
    from _lines group by artist_id
  loop
    n := n + 1;
    insert into public.orders (order_number, checkout_id, buyer_id, artist_id, status, payment_method,
                               subtotal, shipping, total, commission_rate, commission_pkr,
                               ship_name, ship_phone, ship_city, ship_address, ship_notes)
    select 'UG' || to_char(now(), 'YYMM') || '-' || lpad(nextval('public.order_number_seq')::text, 5, '0'),
           c.id, me, g.artist_id,
           case when method = 'cod' then 'placed' else 'awaiting_payment' end::public.order_status,
           method, g.subtotal, g.shipping, g.subtotal + g.shipping,
           settings.commission_rate, round(g.subtotal * settings.commission_rate)::int,
           c.ship_name, c.ship_phone, c.ship_city, c.ship_address, c.ship_notes
    from public.checkouts c where c.id = checkout_id
    returning id into order_id;

    insert into public.order_items (order_id, artwork_id, slug, title, kind, image_src, mat, price_pkr, qty)
    select order_id, artwork_id, slug, title, kind, image_src, mat, price, qty from _lines where artist_id = g.artist_id;

    insert into public.order_events (order_id, status, note, by_user)
    values (order_id, case when method = 'cod' then 'placed' else 'awaiting_payment' end,
            case when method = 'cod' then 'Cash on Delivery' else 'Waiting for online payment' end, me);
  end loop;

  -- 5 · hold the stock (a piece with none left shows as "Sold")
  update public.artworks a
  set quantity = a.quantity - l.qty,
      status = case when a.quantity - l.qty <= 0 then 'sold'::public.artwork_status else a.status end
  from _lines l where l.artwork_id = a.id;

  -- keep the buyer's phone on file (a change clears its verified mark)
  update public.profiles set phone = p_order ->> 'ship_phone'
  where id = me and phone is distinct from p_order ->> 'ship_phone';

  return checkout_id;
end;
$$;

create function public.test_pay(p_checkout uuid, p_success boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.checkouts;
begin
  perform private.release_expired_checkouts();
  select * into c from public.checkouts where id = p_checkout and buyer_id = (select auth.uid()) for update;
  if c.id is null then
    raise exception 'Payment not found.' using errcode = 'P0002';
  end if;
  if c.payment_status <> 'awaiting' then
    return c.payment_status::text;     -- already paid, failed or expired
  end if;
  if p_success then
    update public.checkouts set payment_status = 'paid', paid_at = now() where id = c.id;
    update public.orders set status = 'placed' where checkout_id = c.id and status = 'awaiting_payment';
    insert into public.order_events (order_id, status, note, by_user)
    select id, 'paid', 'Paid online (test payment)', (select auth.uid()) from public.orders where checkout_id = c.id;
    return 'paid';
  else
    perform private.cancel_checkout_stock(c.id, 'Online payment failed');
    update public.checkouts set payment_status = 'failed' where id = c.id;
    return 'failed';
  end if;
end;
$$;

revoke execute on function public.place_order(jsonb, text), public.test_pay(uuid, boolean) from public, anon;
grant execute on function public.place_order(jsonb, text), public.test_pay(uuid, boolean) to authenticated;
