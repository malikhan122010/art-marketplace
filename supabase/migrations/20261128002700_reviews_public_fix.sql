-- =============================================================================
-- Stage 11b · Fix: visitors who aren't logged in read reviews too, and the
-- review rule asks "is this the artist?". Visitors weren't allowed to run that
-- helper, so reading reviews failed for them. Split the rule: visitors get a
-- simple one (visible reviews of public artworks); logged-in people get the
-- full one.
-- =============================================================================

drop policy "reviews: read" on public.reviews;

create policy "reviews: visitors read visible" on public.reviews
  for select to anon
  using (status = 'visible' and exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a)));

create policy "reviews: members read" on public.reviews
  for select to authenticated
  using (
    (status = 'visible' and exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a)))
    or user_id = (select auth.uid())
    or private.is_order_artist(artist_id)
    or (select private.is_admin())
  );
