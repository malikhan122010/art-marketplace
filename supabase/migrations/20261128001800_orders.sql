-- =============================================================================
-- Stage 10b · Checkout and orders (BLUEPRINT §7, §9, D8, D40–D45)
--
-- Plain-language guide:
--   * checkouts      – one per "Place order" press (may cover several artists)
--   * orders         – one per artist in that checkout (each ships separately)
--   * order_items    – the pieces in an order, with the price AT PURCHASE TIME
--   * order_events   – the order's timeline (placed, paid, dispatched…)
--   * Nobody writes these tables directly. place_order() checks every price,
--     stock and rule inside the database; test_pay() is the pretend online
--     payment (D40). Stock is held as soon as the order is placed.
-- =============================================================================

create type public.order_status as enum
  ('awaiting_payment', 'placed', 'confirmed', 'dispatched', 'delivered', 'cancelled', 'refused');
create type public.payment_method as enum ('cod', 'online');
create type public.payment_status as enum ('not_needed', 'awaiting', 'paid', 'failed', 'cancelled', 'refunded');

create sequence public.order_number_seq start 1001;

create table public.checkouts (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users (id) on delete restrict,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null,
  items_total integer not null check (items_total >= 0),
  shipping_total integer not null check (shipping_total >= 0),
  grand_total integer not null check (grand_total >= 0),
  ship_name text not null check (char_length(ship_name) between 2 and 80),
  ship_phone text not null check (ship_phone ~ '^\+923([0-4][0-9]|55)[0-9]{7}$'),
  ship_city text not null check (char_length(ship_city) between 2 and 60),
  ship_address text not null check (char_length(ship_address) between 10 and 300),
  ship_notes text check (char_length(ship_notes) <= 300),
  expires_at timestamptz,               -- online payments must finish before this
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  checkout_id uuid not null references public.checkouts (id) on delete restrict,
  buyer_id uuid not null references auth.users (id) on delete restrict,
  artist_id uuid not null references public.artist_profiles (id) on delete restrict,
  status public.order_status not null,
  payment_method public.payment_method not null,
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  total integer not null check (total >= 0),
  commission_rate numeric(5, 4) not null,          -- snapshot: later rate changes don't affect it
  commission_pkr integer not null check (commission_pkr >= 0),
  ship_name text not null,
  ship_phone text not null,
  ship_city text not null,
  ship_address text not null,
  ship_notes text,
  courier text check (char_length(courier) <= 60),
  tracking_number text check (char_length(tracking_number) <= 80),
  placed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text check (char_length(cancel_reason) <= 300)
);
create index orders_buyer_idx on public.orders (buyer_id, placed_at desc);
create index orders_artist_idx on public.orders (artist_id, placed_at desc);
create index orders_checkout_idx on public.orders (checkout_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  artwork_id uuid references public.artworks (id) on delete set null,
  slug text not null,
  title text not null,
  kind public.artwork_kind not null,
  image_src text,
  mat public.mat_tone not null default 'ivory',
  price_pkr integer not null check (price_pkr >= 0),
  qty integer not null check (qty between 1 and 100)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  note text check (char_length(note) <= 500),
  by_user uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, at);

-- ---------- who may see what ---------------------------------------------------
alter table public.checkouts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;

-- the artist who must ship an order (their own shop)
create function private.is_order_artist(p_artist uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.artist_profiles p where p.id = p_artist and p.user_id = (select auth.uid()));
$$;
grant execute on function private.is_order_artist(uuid) to authenticated;
revoke execute on function private.is_order_artist(uuid) from public, anon;

create policy "checkouts: buyer or admin" on public.checkouts
  for select to authenticated using (buyer_id = (select auth.uid()) or (select private.is_admin()));
create policy "orders: buyer, artist or admin" on public.orders
  for select to authenticated
  using (buyer_id = (select auth.uid()) or private.is_order_artist(artist_id) or (select private.is_admin()));
create policy "order items: with the order" on public.order_items
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.buyer_id = (select auth.uid()) or private.is_order_artist(o.artist_id) or (select private.is_admin()))
  ));
create policy "order events: with the order" on public.order_events
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.buyer_id = (select auth.uid()) or private.is_order_artist(o.artist_id) or (select private.is_admin()))
  ));

grant select on public.checkouts, public.orders, public.order_items, public.order_events to authenticated;

-- ---------- helpers -------------------------------------------------------------

-- Put stock back for online checkouts that were never paid in time.
create function private.release_expired_checkouts() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c record;
begin
  for c in
    select id from public.checkouts
    where payment_status = 'awaiting' and expires_at < now()
    for update skip locked
  loop
    perform private.cancel_checkout_stock(c.id, 'Online payment not completed in time');
    update public.checkouts set payment_status = 'cancelled' where id = c.id;
  end loop;
end;
$$;

-- Cancel every still-open order in a checkout and give the stock back.
create function private.cancel_checkout_stock(p_checkout uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o record;
begin
  for o in select id from public.orders where checkout_id = p_checkout and status in ('awaiting_payment', 'placed', 'confirmed') loop
    perform private.restore_order_stock(o.id);
    update public.orders set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason where id = o.id;
    insert into public.order_events (order_id, status, note) values (o.id, 'cancelled', p_reason);
  end loop;
end;
$$;

create function private.restore_order_stock(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.artworks a
  set quantity = a.quantity + i.qty,
      status = case when a.status = 'sold' then 'published'::public.artwork_status else a.status end
  from public.order_items i
  where i.order_id = p_order and i.artwork_id = a.id;
end;
$$;

revoke execute on function private.release_expired_checkouts(), private.cancel_checkout_stock(uuid, text),
  private.restore_order_stock(uuid) from public, anon, authenticated;
