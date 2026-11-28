-- =============================================================================
-- Stage 11c · Custom artwork requests (D9)
--
-- Plain-language guide (the life of a request):
--   requested  – the buyer sends a brief to an artist with custom orders open
--   quoted     – the artist quotes: price, deposit 30–50%, shipping, days
--   accepted   – the buyer accepts by paying the deposit online (test payment)
--   in_progress– the artist has started (from here the deposit is kept if the
--                buyer cancels; before this it's refunded in full)
--   ready      – the artist shows the finished piece (photo)
--   ordered    – the buyer pays the rest: online, or Cash on Delivery. This
--                creates a NORMAL order, so dispatch, tracking, delivery,
--                refused COD and the monthly commission all work as usual.
--   completed  – that order was delivered
--   declined / cancelled – ended early (with who and why)
-- Messages and progress photos live in custom_updates. Reference and
-- progress photos are private (bucket custom-files): only the buyer, the
-- artist and admins can open them.
-- =============================================================================

create type public.custom_status as enum
  ('requested', 'quoted', 'accepted', 'in_progress', 'ready', 'ordered', 'completed', 'declined', 'cancelled');

create sequence public.custom_number_seq start 101;

create table public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  buyer_id uuid not null references auth.users (id) on delete restrict,
  artist_id uuid not null references public.artist_profiles (id) on delete restrict,
  status public.custom_status not null default 'requested',
  title text not null check (char_length(title) between 3 and 80),
  brief text not null check (char_length(brief) between 20 and 2000),
  size_text text check (char_length(size_text) <= 80),
  budget_min integer check (budget_min between 0 and 10000000),
  budget_max integer check (budget_max between 0 and 10000000),
  wanted_by date,
  ref_paths text[] not null default '{}' check (cardinality(ref_paths) <= 3),
  ship_city text check (char_length(ship_city) <= 60),
  quote_price integer check (quote_price between 500 and 10000000),
  quote_deposit_pct integer check (quote_deposit_pct between 30 and 50),
  quote_shipping integer check (quote_shipping between 0 and 100000),
  quote_days integer check (quote_days between 1 and 365),
  quote_note text check (char_length(quote_note) <= 1000),
  quoted_at timestamptz,
  deposit_pkr integer not null default 0,
  deposit_status text not null default 'none' check (deposit_status in ('none', 'paid', 'refunded', 'kept')),
  deposit_paid_at timestamptz,
  started_at timestamptz,
  ready_at timestamptz,
  order_id uuid references public.orders (id) on delete set null,
  closed_at timestamptz,
  close_reason text check (char_length(close_reason) <= 400),
  closed_by text check (closed_by in ('buyer', 'artist', 'admin', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index custom_requests_buyer_idx on public.custom_requests (buyer_id, created_at desc);
create index custom_requests_artist_idx on public.custom_requests (artist_id, created_at desc);
create trigger custom_requests_updated_at before update on public.custom_requests
  for each row execute function public.set_updated_at();

create table public.custom_updates (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.custom_requests (id) on delete cascade,
  by_user uuid references auth.users (id) on delete set null,
  role text not null check (role in ('buyer', 'artist', 'system')),
  body text check (char_length(body) <= 1000),
  photo_path text check (char_length(photo_path) <= 300),
  at timestamptz not null default now()
);
create index custom_updates_request_idx on public.custom_updates (request_id, at);

alter table public.orders
  add column custom_request_id uuid references public.custom_requests (id) on delete set null,
  add column deposit_pkr integer not null default 0 check (deposit_pkr >= 0);

alter table public.custom_requests enable row level security;
alter table public.custom_updates enable row level security;
create policy "custom requests: buyer, artist or admin" on public.custom_requests
  for select to authenticated
  using (buyer_id = (select auth.uid()) or private.is_order_artist(artist_id) or (select private.is_admin()));
create policy "custom updates: with the request" on public.custom_updates
  for select to authenticated
  using (exists (select 1 from public.custom_requests r where r.id = request_id
                 and (r.buyer_id = (select auth.uid()) or private.is_order_artist(r.artist_id) or (select private.is_admin()))));
grant select on public.custom_requests, public.custom_updates to authenticated;

-- ---------- private photos ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('custom-files', 'custom-files', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- may the logged-in person open this file? (their own, or one used in a request they're part of)
create function private.can_see_custom_file(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) = (select auth.uid())::text
      or (select private.is_admin())
      or exists (
        select 1 from public.custom_requests r
         where (r.buyer_id = (select auth.uid()) or private.is_order_artist(r.artist_id))
           and (p_name = any (r.ref_paths)
                or exists (select 1 from public.custom_updates u where u.request_id = r.id and u.photo_path = p_name))
      );
$$;
grant execute on function private.can_see_custom_file(text) to authenticated;
revoke execute on function private.can_see_custom_file(text) from public, anon;

create policy "custom files: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'custom-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "custom files: people on the request read" on storage.objects
  for select to authenticated
  using (bucket_id = 'custom-files' and private.can_see_custom_file(name));

-- a photo path the caller uploaded themselves, which really exists
create function private.own_custom_file(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_path ~ '^[0-9a-f-]{36}/custom/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
     and split_part(p_path, '/', 1) = (select auth.uid())::text
     and exists (select 1 from storage.objects s where s.bucket_id = 'custom-files' and s.name = p_path);
$$;
revoke execute on function private.own_custom_file(text) from public, anon, authenticated;

create function private.custom_note(p_request uuid, p_role text, p_body text, p_photo text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.custom_updates (request_id, by_user, role, body, photo_path)
  values (p_request, case when p_role = 'system' then null else (select auth.uid()) end, p_role, left(p_body, 1000), p_photo);
$$;
revoke execute on function private.custom_note(uuid, text, text, text) from public, anon, authenticated;

-- ---------- buyer: send a brief ------------------------------------------------------
create function public.create_custom_request(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  shop public.artist_profiles;
  v_refs text[] := '{}';
  v_ref text;
  v_id uuid;
  v_min int := nullif(p ->> 'budget_min', '')::int;
  v_max int := nullif(p ->> 'budget_max', '')::int;
  v_by date := nullif(p ->> 'wanted_by', '')::date;
begin
  if me is null then
    raise exception 'Please log in.' using errcode = '28000';
  end if;
  select * into shop from public.artist_profiles where slug = p ->> 'artist_slug';
  if shop.id is null or shop.verification_status <> 'approved' or not shop.custom_orders then
    raise exception 'This artist isn''t taking custom orders right now.' using errcode = 'CR001';
  end if;
  if shop.user_id = me then
    raise exception 'You can''t send a request to your own shop.' using errcode = 'CR002';
  end if;
  if (select count(*) from public.custom_requests
       where buyer_id = me and artist_id = shop.id and status in ('requested', 'quoted')) >= 3 then
    raise exception 'You already have 3 open requests with this artist. Please wait for their replies.' using errcode = 'CR003';
  end if;
  if char_length(btrim(coalesce(p ->> 'title', ''))) < 3 or char_length(btrim(coalesce(p ->> 'brief', ''))) < 20 then
    raise exception 'Please give a short title and describe your idea (at least 20 characters).' using errcode = '22023';
  end if;
  if v_min is not null and v_max is not null and v_min > v_max then
    raise exception 'The lowest budget is higher than the highest.' using errcode = '22023';
  end if;
  if v_by is not null and v_by < (now() at time zone 'Asia/Karachi')::date + 3 then
    raise exception 'Please allow at least 3 days.' using errcode = '22023';
  end if;
  for v_ref in select jsonb_array_elements_text(coalesce(p -> 'ref_paths', '[]'::jsonb)) limit 3 loop
    if not private.own_custom_file(v_ref) then
      raise exception 'A reference photo wasn''t accepted. Please upload it again.' using errcode = '22023';
    end if;
    v_refs := v_refs || v_ref;
  end loop;

  insert into public.custom_requests (number, buyer_id, artist_id, title, brief, size_text, budget_min, budget_max,
                                      wanted_by, ref_paths, ship_city)
  values ('CR' || to_char(now() at time zone 'Asia/Karachi', 'YYMM') || '-' || lpad(nextval('public.custom_number_seq')::text, 4, '0'),
          me, shop.id, left(btrim(p ->> 'title'), 80), left(btrim(p ->> 'brief'), 2000),
          nullif(left(btrim(coalesce(p ->> 'size_text', '')), 80), ''), v_min, v_max, v_by, v_refs,
          nullif(left(btrim(coalesce(p ->> 'ship_city', '')), 60), ''))
  returning id into v_id;
  perform private.custom_note(v_id, 'system', 'Request sent');
  return v_id;
end;
$$;

-- ---------- artist: quote / decline -------------------------------------------------
create function public.artist_quote_custom(
  p_request uuid, p_price int, p_deposit_pct int, p_shipping int, p_days int, p_note text default null
) returns text language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
begin
  select * into r from public.custom_requests where id = p_request for update;
  if r.id is null or not private.is_order_artist(r.artist_id) then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status not in ('requested', 'quoted') then
    raise exception 'This request can''t be quoted now (it is %).', r.status using errcode = 'CR010';
  end if;
  if p_price is null or p_price < 500 then
    raise exception 'Please enter a price of at least Rs 500.' using errcode = '22023';
  end if;
  if p_deposit_pct is null or p_deposit_pct < 30 or p_deposit_pct > 50 then
    raise exception 'The deposit must be between 30%% and 50%%.' using errcode = '22023';
  end if;
  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'Please enter how many days you need (1–365).' using errcode = '22023';
  end if;
  update public.custom_requests
     set status = 'quoted', quote_price = p_price, quote_deposit_pct = p_deposit_pct,
         quote_shipping = greatest(0, coalesce(p_shipping, 0)), quote_days = p_days,
         quote_note = nullif(left(btrim(coalesce(p_note, '')), 1000), ''), quoted_at = now(),
         deposit_pkr = round(p_price * p_deposit_pct / 100.0)
   where id = r.id;
  perform private.custom_note(r.id, 'artist',
    concat(case when r.status = 'quoted' then 'Updated quote: ' else 'Quote: ' end,
           'Rs ', p_price, ' · deposit ', p_deposit_pct, '% · ready in ', p_days, ' days',
           case when coalesce(p_shipping, 0) > 0 then ' · shipping Rs ' || p_shipping else ' · free shipping' end));
  return 'quoted';
end;
$$;

create function public.artist_decline_custom(p_request uuid, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
  v_reason text := nullif(btrim(left(coalesce(p_reason, ''), 400)), '');
begin
  select * into r from public.custom_requests where id = p_request for update;
  if r.id is null or not private.is_order_artist(r.artist_id) then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status not in ('requested', 'quoted') then
    raise exception 'Only a request that hasn''t been accepted can be declined.' using errcode = 'CR010';
  end if;
  if v_reason is null or char_length(v_reason) < 5 then
    raise exception 'Please tell the buyer why.' using errcode = '22023';
  end if;
  update public.custom_requests set status = 'declined', closed_at = now(), close_reason = v_reason, closed_by = 'artist'
   where id = r.id;
  perform private.custom_note(r.id, 'artist', 'Declined: ' || v_reason);
  return 'declined';
end;
$$;

-- ---------- buyer: accept the quote by paying the deposit (test payment, D40) ----------
create function public.test_pay_custom_deposit(p_request uuid, p_success boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
begin
  select * into r from public.custom_requests where id = p_request and buyer_id = (select auth.uid()) for update;
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status <> 'quoted' then
    raise exception 'There''s no quote waiting for payment.' using errcode = 'CR010';
  end if;
  if not p_success then
    perform private.custom_note(r.id, 'system', 'Deposit payment failed (test). Nothing was charged.');
    return 'failed';
  end if;
  update public.custom_requests set status = 'accepted', deposit_status = 'paid', deposit_paid_at = now() where id = r.id;
  perform private.custom_note(r.id, 'buyer', 'Accepted the quote and paid the deposit: Rs ' || r.deposit_pkr || ' (test payment)');
  return 'accepted';
end;
$$;

-- ---------- artist: start / ready ----------------------------------------------------
create function public.artist_custom_progress(p_request uuid, p_action text, p_note text default null, p_photo text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 1000)), '');
  v_photo text := nullif(btrim(coalesce(p_photo, '')), '');
begin
  select * into r from public.custom_requests where id = p_request for update;
  if r.id is null or not private.is_order_artist(r.artist_id) then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if v_photo is not null and not private.own_custom_file(v_photo) then
    raise exception 'Photo not accepted. Please upload it again.' using errcode = '22023';
  end if;
  if p_action = 'start' then
    if r.status <> 'accepted' then
      raise exception 'Work can start once the deposit is paid.' using errcode = 'CR010';
    end if;
    update public.custom_requests set status = 'in_progress', started_at = now() where id = r.id;
    perform private.custom_note(r.id, 'artist', coalesce(v_note, 'Started work on your piece'), v_photo);
  elsif p_action = 'ready' then
    if r.status <> 'in_progress' then
      raise exception 'Start the work before marking it ready.' using errcode = 'CR010';
    end if;
    if v_photo is null then
      raise exception 'Please add a photo of the finished piece.' using errcode = '22023';
    end if;
    update public.custom_requests set status = 'ready', ready_at = now() where id = r.id;
    perform private.custom_note(r.id, 'artist', coalesce(v_note, 'Your piece is finished!'), v_photo);
  else
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  return p_action;
end;
$$;

-- ---------- either side: messages and progress photos -------------------------------
create function public.post_custom_message(p_request uuid, p_body text, p_photo text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
  v_role text;
  v_body text := nullif(btrim(left(coalesce(p_body, ''), 1000)), '');
  v_photo text := nullif(btrim(coalesce(p_photo, '')), '');
begin
  select * into r from public.custom_requests where id = p_request;
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  v_role := case when r.buyer_id = (select auth.uid()) then 'buyer'
                 when private.is_order_artist(r.artist_id) then 'artist' end;
  if v_role is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status in ('completed', 'declined', 'cancelled') then
    raise exception 'This request is closed.' using errcode = 'CR010';
  end if;
  if v_body is null and v_photo is null then
    raise exception 'Please write a message or add a photo.' using errcode = '22023';
  end if;
  if v_photo is not null and not private.own_custom_file(v_photo) then
    raise exception 'Photo not accepted. Please upload it again.' using errcode = '22023';
  end if;
  if (select count(*) from public.custom_updates where request_id = r.id) >= 300 then
    raise exception 'This conversation is full. Please contact us.' using errcode = 'CR011';
  end if;
  perform private.custom_note(r.id, v_role, v_body, v_photo);
  return 'sent';
end;
$$;

-- ---------- cancelling (D9) ------------------------------------------------------------
create function public.cancel_custom_request(p_request uuid, p_reason text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
  v_role text;
  v_reason text := nullif(btrim(left(coalesce(p_reason, ''), 400)), '');
  v_deposit text;
begin
  select * into r from public.custom_requests where id = p_request for update;
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  v_role := case when r.buyer_id = (select auth.uid()) then 'buyer'
                 when private.is_order_artist(r.artist_id) then 'artist' end;
  if v_role is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status in ('ordered', 'completed', 'declined', 'cancelled') then
    raise exception 'This request can''t be cancelled here (it is %).', r.status using errcode = 'CR010';
  end if;
  if v_role = 'artist' then
    if r.status in ('requested', 'quoted') then
      raise exception 'Use "Decline" for a request that hasn''t been accepted.' using errcode = 'CR010';
    end if;
    if v_reason is null or char_length(v_reason) < 5 then
      raise exception 'Please tell the buyer why.' using errcode = '22023';
    end if;
    v_deposit := 'refunded';                                   -- the artist stops: buyer gets everything back
  else
    v_deposit := case when r.deposit_status <> 'paid' then r.deposit_status
                      when r.status = 'accepted' then 'refunded'   -- before work started: full refund
                      else 'kept' end;                             -- after work started: deposit kept (D9)
  end if;
  update public.custom_requests
     set status = 'cancelled', deposit_status = v_deposit, closed_at = now(), closed_by = v_role,
         close_reason = coalesce(v_reason, case when v_role = 'buyer' then 'Cancelled by the buyer' end)
   where id = r.id;
  perform private.custom_note(r.id, v_role,
    concat('Cancelled', coalesce(': ' || v_reason, ''),
           case when v_deposit = 'refunded' and r.deposit_status = 'paid' then ' · deposit refunded in full (Rs ' || r.deposit_pkr || ')'
                when v_deposit = 'kept' then ' · deposit kept by the artist (work had started)' end));
  return v_deposit;
end;
$$;

-- ---------- buyer: pay the rest → a normal order ---------------------------------------
create function public.custom_place_order(p_request uuid, p_method text, p_ship jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.custom_requests;
  shop public.artist_profiles;
  settings public.platform_settings;
  v_balance int;
  v_checkout uuid;
  v_order uuid;
  v_phone text := p_ship ->> 'ship_phone';
begin
  perform private.tidy_orders();
  select * into r from public.custom_requests where id = p_request and buyer_id = me for update;
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status <> 'ready' then
    raise exception 'The piece isn''t ready for payment yet.' using errcode = 'CR010';
  end if;
  if p_method not in ('cod', 'online') then
    raise exception 'Please choose how to pay.' using errcode = '22023';
  end if;
  select * into shop from public.artist_profiles where id = r.artist_id;
  select * into settings from public.platform_settings where id = 1;
  v_balance := r.quote_price - (case when r.deposit_status = 'paid' then r.deposit_pkr else 0 end);
  if p_method = 'cod' then
    if shop.cod_blocked then
      raise exception 'Cash on Delivery isn''t available from this artist right now. Please pay online.' using errcode = 'OR004';
    end if;
    if v_balance + r.quote_shipping > settings.cod_max_pkr then
      raise exception 'The amount due is over the Cash on Delivery limit; please pay online.' using errcode = 'OR005';
    end if;
  end if;

  insert into public.checkouts (buyer_id, payment_method, payment_status, items_total, shipping_total, grand_total,
                                ship_name, ship_phone, ship_city, ship_address, ship_notes, expires_at)
  values (me, p_method::public.payment_method,
          case when p_method = 'cod' then 'not_needed' else 'awaiting' end::public.payment_status,
          v_balance, r.quote_shipping, v_balance + r.quote_shipping,
          btrim(p_ship ->> 'ship_name'), v_phone, btrim(p_ship ->> 'ship_city'), btrim(p_ship ->> 'ship_address'),
          nullif(btrim(coalesce(p_ship ->> 'ship_notes', '')), ''),
          case when p_method = 'online' then now() + interval '30 minutes' end)
  returning id into v_checkout;

  insert into public.orders (order_number, checkout_id, buyer_id, artist_id, status, payment_method, subtotal, shipping, total,
                             commission_rate, commission_pkr, ship_name, ship_phone, ship_city, ship_address, ship_notes,
                             custom_request_id, deposit_pkr)
  select 'UG' || to_char(now() at time zone 'Asia/Karachi', 'YYMM') || '-' || lpad(nextval('public.order_number_seq')::text, 5, '0'),
         c.id, me, r.artist_id,
         case when p_method = 'cod' then 'placed' else 'awaiting_payment' end::public.order_status,
         p_method::public.payment_method, r.quote_price, r.quote_shipping, r.quote_price + r.quote_shipping,
         settings.commission_rate, round(r.quote_price * settings.commission_rate),
         c.ship_name, c.ship_phone, c.ship_city, c.ship_address, c.ship_notes,
         r.id, case when r.deposit_status = 'paid' then r.deposit_pkr else 0 end
    from public.checkouts c where c.id = v_checkout
  returning id into v_order;

  insert into public.order_items (order_id, artwork_id, slug, title, kind, image_src, mat, price_pkr, qty)
  values (v_order, null, 'custom-' || lower(r.number), 'Custom: ' || r.title, 'original', null, 'ivory', r.quote_price, 1);
  insert into public.order_events (order_id, status, note, by_user)
  values (v_order, case when p_method = 'cod' then 'placed' else 'awaiting_payment' end,
          concat('Custom piece ', r.number, ' · deposit paid Rs ', case when r.deposit_status = 'paid' then r.deposit_pkr else 0 end,
                 case when p_method = 'cod' then ' · pay the rest on delivery' else ' · waiting for online payment' end), me);

  update public.custom_requests set status = 'ordered', order_id = v_order where id = r.id;
  update public.profiles set phone = coalesce(phone, v_phone) where id = me;
  perform private.custom_note(r.id, 'buyer',
    case when p_method = 'cod' then 'Chose Cash on Delivery for the rest' else 'Paying the rest online' end);
  return v_checkout;
end;
$$;

-- When the custom order moves on, the request follows.
create function private.custom_follow_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.custom_request_id is null or new.status = old.status then
    return new;
  end if;
  if new.status = 'delivered' then
    update public.custom_requests set status = 'completed', closed_at = now() where id = new.custom_request_id and status = 'ordered';
    perform private.custom_note(new.custom_request_id, 'system', 'Delivered. Enjoy your piece!');
  elsif new.status = 'cancelled' then
    -- payment failed or ran out of time: back to "ready" so the buyer can pay again
    update public.custom_requests set status = 'ready', order_id = null where id = new.custom_request_id and status = 'ordered';
    perform private.custom_note(new.custom_request_id, 'system', 'Payment not completed. You can choose how to pay again.');
  elsif new.status = 'refused' then
    update public.custom_requests
       set status = 'cancelled', deposit_status = 'kept', closed_at = now(), closed_by = 'system',
           close_reason = 'The parcel was refused at delivery'
     where id = new.custom_request_id;
    perform private.custom_note(new.custom_request_id, 'system', 'The parcel was refused at delivery. The deposit is kept.');
  end if;
  return new;
end;
$$;
revoke execute on function private.custom_follow_order() from public, anon, authenticated;
create trigger orders_custom_follow after update of status on public.orders
  for each row execute function private.custom_follow_order();

revoke execute on function public.create_custom_request(jsonb), public.artist_quote_custom(uuid, int, int, int, int, text),
  public.artist_decline_custom(uuid, text), public.test_pay_custom_deposit(uuid, boolean),
  public.artist_custom_progress(uuid, text, text, text), public.post_custom_message(uuid, text, text),
  public.cancel_custom_request(uuid, text), public.custom_place_order(uuid, text, jsonb) from public, anon;
grant execute on function public.create_custom_request(jsonb), public.artist_quote_custom(uuid, int, int, int, int, text),
  public.artist_decline_custom(uuid, text), public.test_pay_custom_deposit(uuid, boolean),
  public.artist_custom_progress(uuid, text, text, text), public.post_custom_message(uuid, text, text),
  public.cancel_custom_request(uuid, text), public.custom_place_order(uuid, text, jsonb) to authenticated;
