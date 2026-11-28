-- =============================================================================
-- Stage 8a · Artist applications (BLUEPRINT D6, D7, D34)
--
-- Plain-language guide:
--   * artist_profiles keeps the PUBLIC side of a shop (name, city, story…).
--   * artist_applications keeps the PRIVATE review side (portfolio photos,
--     phone, your notes). Only the applicant and admins can see it.
--   * artist_verifications keeps the CNIC + selfie file locations. Only the
--     applicant (to replace them) and admins can see it; the files themselves
--     live in a private storage area and are deleted 30 days after a decision.
--   * Applicants never write these tables directly. They call
--     submit_artist_application(), which checks everything and can only ever
--     set the status to "pending" (under review).
-- =============================================================================

-- "Needs changes" becomes its own status
alter type public.verification_status add value if not exists 'changes_requested' after 'pending';

-- the art forms a shop works in (the six worlds), shown publicly later
alter table public.artist_profiles add column art_forms text[] not null default '{}';
alter table public.artist_profiles
  add constraint artist_profiles_lengths check (
    char_length(name) between 2 and 60
    and char_length(city) between 2 and 60
    and char_length(discipline) between 2 and 60
    and char_length(bio) <= 800
    and char_length(coalesce(story, '')) <= 1500
  ) not valid;   -- not re-checked on the sample rows

-- ---------- private review data ----------------------------------------------
create table public.artist_applications (
  artist_id uuid primary key references public.artist_profiles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  portfolio_photos text[] not null default '{}'
    check (cardinality(portfolio_photos) between 3 and 8),
  portfolio_links text[] not null default '{}'
    check (cardinality(portfolio_links) <= 3),
  phone text not null check (phone ~ '^\+923[0-9]{9}$'),
  phone_confirmed boolean not null default false,   -- ticked by an admin after calling (D6)
  review_note text check (char_length(review_note) <= 1000),
  consent_at timestamptz not null,
  submitted_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);

create table public.artist_verifications (
  artist_id uuid primary key references public.artist_profiles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  cnic_front text not null,
  cnic_back text not null,
  selfie text not null,
  selfie_kind text not null check (selfie_kind in ('photo', 'video')),
  uploaded_at timestamptz not null default now(),
  delete_after date,          -- set to decision date + 30 days (D7)
  files_deleted_at timestamptz
);

alter table public.artist_applications enable row level security;
alter table public.artist_verifications enable row level security;

create policy "applications: own or admin" on public.artist_applications
  for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "verifications: own or admin" on public.artist_verifications
  for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));

grant select on public.artist_applications, public.artist_verifications to authenticated;

-- ---------- private file storage ---------------------------------------------
-- portfolio: photos of past work for the review (private until approved)
-- verification: CNIC front/back and the selfie photo or short video
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio', 'portfolio', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('verification', 'verification', false, 20971520,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

-- Each person may only touch files inside their own folder ("<their id>/…").
create policy "portfolio: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "portfolio: owner or admin reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'portfolio' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
create policy "portfolio: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "verification: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'verification' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "verification: owner or admin reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'verification' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
create policy "verification: owner or admin deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'verification' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));

-- ---------- helpers -----------------------------------------------------------

-- Words that can't be shop addresses (they'd clash with site pages).
create function private.reserved_shop_address(s text) returns boolean
language sql immutable set search_path = '' as $$
  select s = any (array['admin', 'dashboard', 'account', 'apply', 'new', 'edit', 'settings', 'login', 'signup',
    'sell', 'explore', 'artists', 'artist', 'artwork', 'category', 'search', 'api', 'auth', 'help', 'about',
    'untitled', 'untitled-gallery', 'gallery', 'support', 'official', 'team', 'staff']);
$$;

-- Is this shop address free? (signed-in people only; doesn't reveal anything else)
create function public.shop_address_available(address text) returns boolean
language sql stable security definer set search_path = '' as $$
  select address ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     and char_length(address) between 3 and 40
     and not private.reserved_shop_address(address)
     and not exists (
       select 1 from public.artist_profiles p
       where p.slug = address and p.user_id is distinct from (select auth.uid())
     );
$$;
revoke execute on function public.shop_address_available(text) from public, anon;
grant execute on function public.shop_address_available(text) to authenticated;

-- Send (or re-send after "needs changes") an artist application.
-- Everything an applicant can set goes through here; the status can only
-- become "pending". Files must be inside the applicant's own folder.
create function public.submit_artist_application(application jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  shop public.artist_profiles;
  prefix text;
  photos text[];
  links text[];
  forms text[];
  f text;
begin
  if me is null then
    raise exception 'Please log in first.' using errcode = '28000';
  end if;
  prefix := me::text || '/';

  select * into shop from public.artist_profiles where user_id = me;
  if found and shop.verification_status not in ('pending', 'changes_requested') then
    raise exception 'This application can no longer be changed.' using errcode = '42501';
  end if;

  if not public.shop_address_available(application ->> 'slug') then
    raise exception 'That shop address is not available.' using errcode = '23505';
  end if;

  photos := array(select jsonb_array_elements_text(application -> 'portfolio_photos'));
  links := array(select jsonb_array_elements_text(coalesce(application -> 'portfolio_links', '[]'::jsonb)));
  forms := array(select jsonb_array_elements_text(application -> 'art_forms'));

  foreach f in array photos || array[application ->> 'cnic_front', application ->> 'cnic_back', application ->> 'selfie'] loop
    if f is null or left(f, char_length(prefix)) <> prefix or f like '%..%' then
      raise exception 'Uploaded files must be your own.' using errcode = '42501';
    end if;
  end loop;
  foreach f in array links loop
    if f !~ '^https://[^\s]{4,300}$' then
      raise exception 'Links must start with https://' using errcode = '22023';
    end if;
  end loop;
  if cardinality(forms) = 0 or exists (
    select 1 from unnest(forms) x where x not in (select slug from public.categories)
  ) then
    raise exception 'Please choose the art forms you work in.' using errcode = '22023';
  end if;

  if found then
    update public.artist_profiles set
      slug = application ->> 'slug',
      name = application ->> 'name',
      city = application ->> 'city',
      discipline = application ->> 'discipline',
      bio = application ->> 'bio',
      story = nullif(application ->> 'story', ''),
      years_practising = coalesce((application ->> 'years_practising')::int, 0),
      art_forms = forms,
      verification_status = 'pending'
    where id = shop.id
    returning * into shop;
  else
    insert into public.artist_profiles
      (user_id, slug, name, city, discipline, bio, story, years_practising, art_forms, verification_status)
    values
      (me, application ->> 'slug', application ->> 'name', application ->> 'city', application ->> 'discipline',
       application ->> 'bio', nullif(application ->> 'story', ''),
       coalesce((application ->> 'years_practising')::int, 0), forms, 'pending')
    returning * into shop;
  end if;

  insert into public.artist_applications
    (artist_id, user_id, portfolio_photos, portfolio_links, phone, consent_at, submitted_at)
  values
    (shop.id, me, photos, links, application ->> 'phone', now(), now())
  on conflict (artist_id) do update set
    portfolio_photos = excluded.portfolio_photos,
    portfolio_links = excluded.portfolio_links,
    phone_confirmed = case when artist_applications.phone = excluded.phone then artist_applications.phone_confirmed else false end,
    phone = excluded.phone,
    consent_at = excluded.consent_at,
    submitted_at = excluded.submitted_at;

  insert into public.artist_verifications (artist_id, user_id, cnic_front, cnic_back, selfie, selfie_kind)
  values (shop.id, me, application ->> 'cnic_front', application ->> 'cnic_back', application ->> 'selfie',
          application ->> 'selfie_kind')
  on conflict (artist_id) do update set
    cnic_front = excluded.cnic_front,
    cnic_back = excluded.cnic_back,
    selfie = excluded.selfie,
    selfie_kind = excluded.selfie_kind,
    uploaded_at = now();

  -- keep the account's phone in step (a change clears its verified mark)
  update public.profiles set phone = application ->> 'phone' where id = me and phone is distinct from application ->> 'phone';

  return shop.id;
end;
$$;
revoke execute on function public.submit_artist_application(jsonb) from public, anon;
grant execute on function public.submit_artist_application(jsonb) to authenticated;

-- Applicants no longer need (or get) direct write access to shops;
-- admins change shops through their own functions (Stage 8d).
revoke insert, update, delete on public.artist_profiles from authenticated;
