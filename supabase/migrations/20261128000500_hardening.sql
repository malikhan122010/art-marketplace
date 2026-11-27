-- =============================================================================
-- Stage 7d · Security review fixes (from the Supabase advisor)
--
-- 1. Helper functions used inside the security rules move to a "private"
--    schema that the public web API doesn't expose, so nobody can call them
--    directly. (The rules keep working: they point at the functions
--    themselves, not at their names.)
-- 2. One combined rule per table and action instead of several overlapping
--    ones: same permissions, checked faster.
-- =============================================================================

-- 1 · private helpers --------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

alter function public.is_admin() set schema private;
alter function public.artwork_is_public(public.artworks) set schema private;
alter function public.artwork_search_document(public.artworks) set schema private;
alter function public.craft_words(text) set schema private;

-- functions that called these by name need the new location
create or replace function private.artwork_search_document(a public.artworks) returns tsvector
language sql stable security definer set search_path = '' as $$
  select
    setweight(to_tsvector('english', coalesce(a.title, '') || ' ' || coalesce(p.name, '')), 'A') ||
    setweight(to_tsvector('english',
      coalesce(c.name, '') || ' ' || private.craft_words(a.craft) || ' ' ||
      coalesce(a.medium, '') || ' ' || array_to_string(a.materials, ' ')), 'B') ||
    setweight(to_tsvector('english',
      coalesce(p.city, '') || ' ' || coalesce(p.discipline, '') || ' ' || a.kind::text), 'C') ||
    setweight(to_tsvector('english', coalesce(a.description, '') || ' ' || coalesce(a.process, '')), 'D')
  from (select 1) one
  left join public.artist_profiles p on p.id = a.artist_id
  left join public.categories c on c.slug = a.category_slug;
$$;

create or replace function public.artworks_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.search_vector := private.artwork_search_document(new);
  return new;
end;
$$;

create or replace function public.artist_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.artworks set search_vector = private.artwork_search_document(artworks)
  where artist_id = new.id;
  return null;
end;
$$;

create or replace function public.category_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.artworks set search_vector = private.artwork_search_document(artworks)
  where category_slug = new.slug;
  return null;
end;
$$;

revoke execute on function private.artwork_search_document(public.artworks), private.craft_words(text)
  from public, anon, authenticated;
revoke execute on function public.artworks_refresh_search(), public.artist_refresh_search(),
  public.category_refresh_search() from public, anon, authenticated;
-- the rule helpers must stay usable by the rules themselves
revoke execute on function private.is_admin(), private.artwork_is_public(public.artworks) from public;
grant execute on function private.is_admin(), private.artwork_is_public(public.artworks) to anon, authenticated;

-- 2 · one rule per table and action ------------------------------------------

-- profiles
drop policy "profiles: update own" on public.profiles;
drop policy "profiles: admin updates" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- artist shops
drop policy "artists: public approved" on public.artist_profiles;
drop policy "artists: owner reads own" on public.artist_profiles;
drop policy "artists: admin manages" on public.artist_profiles;
create policy "artists: read" on public.artist_profiles
  for select to anon, authenticated
  using (verification_status = 'approved' or user_id = (select auth.uid()) or (select private.is_admin()));
create policy "artists: admin inserts" on public.artist_profiles
  for insert to authenticated with check ((select private.is_admin()));
create policy "artists: admin updates" on public.artist_profiles
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "artists: admin deletes" on public.artist_profiles
  for delete to authenticated using ((select private.is_admin()));

-- categories
drop policy "categories: admin manages" on public.categories;
create policy "categories: admin inserts" on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy "categories: admin updates" on public.categories
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "categories: admin deletes" on public.categories
  for delete to authenticated using ((select private.is_admin()));

-- artworks
drop policy "artworks: public" on public.artworks;
drop policy "artworks: owner reads own" on public.artworks;
drop policy "artworks: admin manages" on public.artworks;
create policy "artworks: read" on public.artworks
  for select to anon, authenticated
  using (
    private.artwork_is_public(artworks)
    or exists (select 1 from public.artist_profiles p where p.id = artist_id and p.user_id = (select auth.uid()))
    or (select private.is_admin())
  );
create policy "artworks: admin inserts" on public.artworks
  for insert to authenticated with check ((select private.is_admin()));
create policy "artworks: admin updates" on public.artworks
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "artworks: admin deletes" on public.artworks
  for delete to authenticated using ((select private.is_admin()));

-- images
drop policy "images: public with artwork" on public.artwork_images;
drop policy "images: admin manages" on public.artwork_images;
create policy "images: read" on public.artwork_images
  for select to anon, authenticated
  using (
    exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a))
    or (select private.is_admin())
  );
create policy "images: admin inserts" on public.artwork_images
  for insert to authenticated with check ((select private.is_admin()));
create policy "images: admin updates" on public.artwork_images
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "images: admin deletes" on public.artwork_images
  for delete to authenticated using ((select private.is_admin()));

-- reviews
drop policy "reviews: public" on public.reviews;
drop policy "reviews: admin manages" on public.reviews;
create policy "reviews: read" on public.reviews
  for select to anon, authenticated
  using (
    exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a))
    or (select private.is_admin())
  );
create policy "reviews: admin inserts" on public.reviews
  for insert to authenticated with check ((select private.is_admin()));
create policy "reviews: admin updates" on public.reviews
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "reviews: admin deletes" on public.reviews
  for delete to authenticated using ((select private.is_admin()));
