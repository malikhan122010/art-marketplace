-- =============================================================================
-- Stage 11b · Reviews (D51)
--
-- Plain-language guide:
--   * The reviews table from Stage 7a (sample reviews) is extended for real
--     buyer reviews. Only a buyer whose order was DELIVERED can review a
--     piece from it, once per piece (they can edit their review later).
--   * 1–5 stars, a short text, and an optional photo (public bucket
--     review-photos, in the buyer's own folder).
--   * Reviews show straight away. The admin can hide abusive ones (with a
--     reason the buyer sees); the artist can reply once.
--   * The public sees the buyer's first name + initial and city, never their
--     account or order.
-- =============================================================================

create type public.review_status as enum ('visible', 'hidden');

alter table public.reviews
  add column artist_id uuid references public.artist_profiles (id) on delete cascade,
  add column order_id uuid references public.orders (id) on delete set null,
  add column photo_path text check (photo_path is null or char_length(photo_path) <= 300),
  add column status public.review_status not null default 'visible',
  add column hidden_reason text check (char_length(hidden_reason) <= 300),
  add column artist_reply text check (char_length(artist_reply) between 2 and 600),
  add column replied_at timestamptz,
  add column updated_at timestamptz not null default now(),
  add constraint reviews_text_length check (is_sample or char_length(text) between 10 and 1000),
  add constraint reviews_author_length check (char_length(author_name) between 1 and 40);
update public.reviews r set artist_id = a.artist_id from public.artworks a where a.id = r.artwork_id;
alter table public.reviews alter column artist_id set not null;
create unique index reviews_one_per_buyer on public.reviews (user_id, artwork_id) where user_id is not null;
create index reviews_artist_idx on public.reviews (artist_id, created_at desc);
create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

drop policy "reviews: read" on public.reviews;
create policy "reviews: read" on public.reviews
  for select to anon, authenticated
  using (
    (status = 'visible' and exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a)))
    or user_id = (select auth.uid())
    or private.is_order_artist(artist_id)
    or (select private.is_admin())
  );
-- visitors only get the public columns (no account or order ids, no hide reasons)
revoke select on public.reviews from anon;
grant select (id, artwork_id, artist_id, author_name, city, rating, text, reviewed_on, is_sample, photo_path, status,
              artist_reply, replied_at, created_at)
  on public.reviews to anon;

-- ---------- photos ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "review photos: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "review photos: owner reads own" on storage.objects
  for select to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "review photos: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- buyer: write or edit a review ------------------------------------------
create function public.submit_review(
  p_order uuid, p_artwork uuid, p_rating int, p_body text, p_photo_path text default null, p_remove_photo boolean default false
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  o public.orders;
  v_body text := btrim(coalesce(p_body, ''));
  v_photo text := nullif(btrim(coalesce(p_photo_path, '')), '');
  v_name text;
  v_id uuid;
begin
  if me is null then
    raise exception 'Please log in.' using errcode = '28000';
  end if;
  select * into o from public.orders where id = p_order and buyer_id = me;
  if o.id is null then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if o.status <> 'delivered' then
    raise exception 'You can review a piece once it has been delivered.' using errcode = 'RV001';
  end if;
  if not exists (select 1 from public.order_items i where i.order_id = o.id and i.artwork_id = p_artwork) then
    raise exception 'That piece isn''t in this order.' using errcode = 'RV002';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Please choose 1 to 5 stars.' using errcode = '22023';
  end if;
  if char_length(v_body) < 10 or char_length(v_body) > 1000 then
    raise exception 'Please write between 10 and 1,000 characters.' using errcode = '22023';
  end if;
  if v_photo is not null then
    -- only the buyer's own uploaded photo, and only if it really exists
    if split_part(v_photo, '/', 1) <> me::text or v_photo !~ '^[0-9a-f-]{36}/reviews/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$' then
      raise exception 'Photo not accepted.' using errcode = '22023';
    end if;
    if not exists (select 1 from storage.objects s where s.bucket_id = 'review-photos' and s.name = v_photo) then
      raise exception 'Photo upload not found. Please try again.' using errcode = '22023';
    end if;
  end if;

  -- "Ayesha K." from the profile name (or "A buyer")
  select coalesce(
           nullif(initcap(split_part(btrim(p.full_name), ' ', 1))
                  || coalesce(' ' || nullif(upper(left(split_part(btrim(p.full_name), ' ', 2), 1)), '') || '.', ''), ''),
           'A buyer')
    into v_name from public.profiles p where p.id = me;
  v_name := left(coalesce(v_name, 'A buyer'), 40);

  select id into v_id from public.reviews where user_id = me and artwork_id = p_artwork for update;
  if v_id is null then
    insert into public.reviews (artwork_id, artist_id, user_id, order_id, author_name, city, rating, text, photo_path, reviewed_on)
    values (p_artwork, o.artist_id, me, o.id, v_name, left(o.ship_city, 60), p_rating, v_body, v_photo, private.karachi_today())
    returning id into v_id;
  else
    update public.reviews
       set rating = p_rating, text = v_body, author_name = v_name,
           photo_path = case when p_remove_photo then null else coalesce(v_photo, photo_path) end
     where id = v_id;
  end if;
  return v_id;
end;
$$;

-- ---------- artist: reply once ------------------------------------------------------
create function public.reply_to_review(p_review uuid, p_reply text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.reviews;
  v_reply text := btrim(coalesce(p_reply, ''));
begin
  select * into r from public.reviews where id = p_review for update;
  if r.id is null or not private.is_order_artist(r.artist_id) then
    raise exception 'Review not found.' using errcode = 'P0002';
  end if;
  if r.artist_reply is not null then
    raise exception 'You''ve already replied to this review.' using errcode = 'RV003';
  end if;
  if char_length(v_reply) < 2 or char_length(v_reply) > 600 then
    raise exception 'Please write a reply of up to 600 characters.' using errcode = '22023';
  end if;
  update public.reviews set artist_reply = v_reply, replied_at = now() where id = r.id;
end;
$$;

-- ---------- admin: hide or show again ----------------------------------------------
create function public.admin_set_review_visibility(p_review uuid, p_visible boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.reviews;
  v_reason text := nullif(btrim(left(coalesce(p_reason, ''), 300)), '');
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into r from public.reviews where id = p_review for update;
  if r.id is null then
    raise exception 'Review not found.' using errcode = 'P0002';
  end if;
  if not p_visible and v_reason is null then
    raise exception 'Please write a short reason (the buyer sees it).' using errcode = '22023';
  end if;
  update public.reviews
     set status = case when p_visible then 'visible' else 'hidden' end::public.review_status,
         hidden_reason = case when p_visible then null else v_reason end
   where id = r.id;
  perform private.log_admin(case when p_visible then 'review_shown' else 'review_hidden' end, 'review', r.id::text, v_reason);
end;
$$;

revoke execute on function public.submit_review(uuid, uuid, int, text, text, boolean),
  public.reply_to_review(uuid, text), public.admin_set_review_visibility(uuid, boolean, text) from public, anon;
grant execute on function public.submit_review(uuid, uuid, int, text, text, boolean),
  public.reply_to_review(uuid, text), public.admin_set_review_visibility(uuid, boolean, text) to authenticated;
