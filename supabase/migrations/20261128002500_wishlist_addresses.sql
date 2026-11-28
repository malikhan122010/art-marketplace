-- =============================================================================
-- Stage 11a · Wishlist in the account (D52) and saved delivery addresses
--
-- Plain-language guide:
--   * wishlist_items  – pieces a logged-in person saved. Logged-out visitors
--                       keep theirs on the device; it moves here after login.
--   * saved_addresses – up to 10 delivery addresses per person, one default,
--                       offered at checkout.
--   * Each person only ever sees and changes their own rows.
-- =============================================================================

create table public.wishlist_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create index wishlist_items_artwork_idx on public.wishlist_items (artwork_id);

alter table public.wishlist_items enable row level security;
create policy "wishlist: own rows" on public.wishlist_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wishlist: add own" on public.wishlist_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "wishlist: remove own" on public.wishlist_items
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.wishlist_items to authenticated;

-- keep each wishlist to a sensible size
create function private.wishlist_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.wishlist_items where user_id = new.user_id) >= 200 then
    raise exception 'Your wishlist is full (200 pieces).' using errcode = 'WL001';
  end if;
  return new;
end;
$$;
revoke execute on function private.wishlist_limit() from public, anon, authenticated;
create trigger wishlist_items_limit before insert on public.wishlist_items
  for each row execute function private.wishlist_limit();

create table public.saved_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null default 'Home' check (char_length(label) between 1 and 30),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^\+923([0-4][0-9]|55)[0-9]{7}$'),
  city text not null check (char_length(city) between 2 and 60),
  address text not null check (char_length(address) between 10 and 300),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index saved_addresses_user_idx on public.saved_addresses (user_id);
create unique index saved_addresses_one_default on public.saved_addresses (user_id) where is_default;
create trigger saved_addresses_updated_at before update on public.saved_addresses
  for each row execute function public.set_updated_at();

alter table public.saved_addresses enable row level security;
create policy "addresses: own rows" on public.saved_addresses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "addresses: add own" on public.saved_addresses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "addresses: change own" on public.saved_addresses
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "addresses: remove own" on public.saved_addresses
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.saved_addresses to authenticated;

create function private.address_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.saved_addresses where user_id = new.user_id) >= 10 then
    raise exception 'You can save up to 10 addresses.' using errcode = 'AD001';
  end if;
  return new;
end;
$$;
revoke execute on function private.address_limit() from public, anon, authenticated;
create trigger saved_addresses_limit before insert on public.saved_addresses
  for each row execute function private.address_limit();
