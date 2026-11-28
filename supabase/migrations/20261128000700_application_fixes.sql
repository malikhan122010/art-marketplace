-- =============================================================================
-- Stage 8a · Fixes from the application security test
-- 1. The link check used a repeat count Postgres doesn't allow ({4,300});
--    links are now checked as "https:// + no spaces" with a length limit.
-- 2. New tables were automatically opened to visitors and signed-in users at
--    the table level (the row rules still blocked them). Close that layer
--    too, and make tables created from now on start closed: every migration
--    grants exactly what it needs.
-- =============================================================================

create or replace function public.submit_artist_application(application jsonb) returns uuid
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
    if f !~ '^https://[^[:space:]]+$' or char_length(f) > 300 then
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

revoke all on public.artist_applications, public.artist_verifications from anon, authenticated;
grant select on public.artist_applications, public.artist_verifications to authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
