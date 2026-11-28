-- =============================================================================
-- Stage 8b · Shop profile
-- Approved artists can edit their public shop details and add a profile
-- photo. They do it through update_my_shop(), which only ever touches THEIR
-- shop, only once it's approved, and never the address, status or anything
-- admin-only. Profile photos are public (they're shown on the site).
-- =============================================================================

alter table public.artist_profiles add column avatar_path text check (char_length(avatar_path) <= 300);
alter table public.artist_profiles
  add constraint artist_profiles_commission_time check (char_length(commission_time) <= 40) not valid;

-- public bucket: anyone can view profile photos; each artist can only add or
-- remove files inside their own folder ("<their id>/…")
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatars: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner reads own" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.update_my_shop(shop jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  mine public.artist_profiles;
  forms text[];
  avatar text := nullif(shop ->> 'avatar_path', '');
begin
  if me is null then
    raise exception 'Please log in first.' using errcode = '28000';
  end if;
  select * into mine from public.artist_profiles where user_id = me;
  if mine.id is null or mine.verification_status <> 'approved' then
    raise exception 'Your shop can be edited once it is approved.' using errcode = '42501';
  end if;

  forms := array(select jsonb_array_elements_text(shop -> 'art_forms'));
  if cardinality(forms) = 0 or exists (
    select 1 from unnest(forms) x where x not in (select slug from public.categories)
  ) then
    raise exception 'Please choose the art forms you work in.' using errcode = '22023';
  end if;
  if avatar is not null and (left(avatar, char_length(me::text) + 1) <> me::text || '/' or avatar like '%..%') then
    raise exception 'Profile photo must be your own upload.' using errcode = '42501';
  end if;
  if char_length(coalesce(shop ->> 'bio', '')) < 40 then
    raise exception 'Please write a short bio (40+ characters).' using errcode = '22023';
  end if;

  update public.artist_profiles set
    name = shop ->> 'name',
    city = shop ->> 'city',
    discipline = shop ->> 'discipline',
    bio = shop ->> 'bio',
    story = nullif(shop ->> 'story', ''),
    years_practising = coalesce((shop ->> 'years_practising')::int, 0),
    art_forms = forms,
    custom_orders = coalesce((shop ->> 'custom_orders')::boolean, false),
    commission_time = case when coalesce((shop ->> 'custom_orders')::boolean, false)
                           then nullif(trim(shop ->> 'commission_time'), '') end,
    avatar_path = avatar
  where id = mine.id;
end;
$$;
revoke execute on function public.update_my_shop(jsonb) from public, anon;
grant execute on function public.update_my_shop(jsonb) to authenticated;
