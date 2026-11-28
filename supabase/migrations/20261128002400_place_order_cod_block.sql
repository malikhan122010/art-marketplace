-- =============================================================================
-- Stage 10d · place_order now also refuses Cash on Delivery for pieces whose
-- artist is 30+ days late with their commission (artist_profiles.cod_blocked, D44).
-- =============================================================================

create or replace function public.place_order(p_order jsonb, p_method text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  method public.payment_method;
  settings public.platform_settings;
  item jsonb;
  art record;
  v_qty int;
  v_checkout uuid;
  v_order uuid;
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
  drop table if exists _lines;
  create temp table _lines (artwork_id uuid, artist_id uuid, slug text, title text, kind public.artwork_kind,
    image_src text, mat public.mat_tone, price int, qty int, shipping int, cod boolean) on commit drop;
  for item in select * from jsonb_array_elements(p_order -> 'items') loop
    v_qty := greatest(1, least(100, coalesce((item ->> 'qty')::int, 1)));
    select a.id, a.artist_id, a.slug, a.title, a.kind, a.price_pkr, a.quantity, a.shipping_fee_pkr, a.cod_available,
           a.status, a.mat, p.user_id as owner, p.verification_status, p.cod_blocked,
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
    if art.kind = 'original' then v_qty := 1; end if;
    if exists (select 1 from _lines l where l.artwork_id = art.id) then
      raise exception '“%” is in your bag twice.', art.title using errcode = '22023';
    end if;
    if v_qty > art.quantity then
      raise exception 'Only % left of “%”.', art.quantity, art.title using errcode = 'OR003';
    end if;
    insert into _lines values (art.id, art.artist_id, art.slug, art.title, art.kind, art.image_src, art.mat,
                               art.price_pkr, v_qty, art.shipping_fee_pkr, art.cod_available and not art.cod_blocked);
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
  returning id into v_checkout;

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
    from public.checkouts c where c.id = v_checkout
    returning id into v_order;

    insert into public.order_items (order_id, artwork_id, slug, title, kind, image_src, mat, price_pkr, qty)
    select v_order, l.artwork_id, l.slug, l.title, l.kind, l.image_src, l.mat, l.price, l.qty from _lines l where l.artist_id = g.artist_id;

    insert into public.order_events (order_id, status, note, by_user)
    values (v_order, case when method = 'cod' then 'placed' else 'awaiting_payment' end,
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

  return v_checkout;
end;
$$;
