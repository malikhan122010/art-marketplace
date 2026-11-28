-- =============================================================================
-- Stage 9 · Admin panel tools (BLUEPRINT D39)
-- Every function checks private.is_admin() itself and writes to admin_actions.
--   admin_update_commission(rate, note)    – change the commission (0–30%)
--   admin_set_shop_status(artist, status)  – pause (suspend) or restore a shop;
--       a paused shop and all its artworks vanish from the gallery
--   admin_set_curation(artwork, featured, trending) – homepage picks (1–3)
--   admin_take_down_artwork(artwork, note) – remove a live piece, with a note
-- =============================================================================

create function public.admin_update_commission(p_rate numeric, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old numeric;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_rate is null or p_rate < 0 or p_rate > 0.30 then
    raise exception 'Commission must be between 0%% and 30%%.' using errcode = '22023';
  end if;
  select commission_rate into old from public.platform_settings where id = 1 for update;
  update public.platform_settings
  set commission_rate = round(p_rate, 4), updated_by = (select auth.uid())
  where id = 1;
  perform private.log_admin('commission_changed', 'settings', '1',
    concat(round(old * 100, 2), '% → ', round(p_rate * 100, 2), '%',
           case when nullif(trim(coalesce(p_note, '')), '') is not null then ' · ' || trim(p_note) end));
end;
$$;

create function public.admin_set_shop_status(p_artist uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  shop public.artist_profiles;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'suspended') then
    raise exception 'Unknown status.' using errcode = '22023';
  end if;
  select * into shop from public.artist_profiles where id = p_artist for update;
  if shop.id is null then
    raise exception 'Shop not found.' using errcode = 'P0002';
  end if;
  if not (shop.verification_status = 'approved' and p_status = 'suspended')
     and not (shop.verification_status = 'suspended' and p_status = 'approved') then
    raise exception 'Only live shops can be paused, and only paused shops restored.' using errcode = 'AP020';
  end if;
  if p_status = 'suspended' and char_length(trim(coalesce(p_note, ''))) < 5 then
    raise exception 'Please write a short reason for pausing the shop.' using errcode = 'AP021';
  end if;
  update public.artist_profiles set verification_status = p_status::public.verification_status where id = p_artist;
  perform private.log_admin(case when p_status = 'suspended' then 'shop_paused' else 'shop_restored' end,
                            'artist', p_artist::text, nullif(trim(coalesce(p_note, '')), ''));
end;
$$;

create function public.admin_set_curation(p_artwork uuid, p_featured int, p_trending int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.artworks;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if (p_featured is not null and p_featured not between 1 and 3) or (p_trending is not null and p_trending not between 1 and 3) then
    raise exception 'Positions are 1, 2 or 3.' using errcode = '22023';
  end if;
  select * into a from public.artworks where id = p_artwork for update;
  if a.id is null or a.status <> 'published' then
    raise exception 'Only live artworks can be featured.' using errcode = 'AP022';
  end if;
  -- a position belongs to one piece at a time: move the old holder out
  if p_featured is not null then
    update public.artworks set featured_rank = null where featured_rank = p_featured and id <> p_artwork;
  end if;
  if p_trending is not null then
    update public.artworks set trending_rank = null where trending_rank = p_trending and id <> p_artwork;
  end if;
  update public.artworks set featured_rank = p_featured, trending_rank = p_trending where id = p_artwork;
  perform private.log_admin('curation_changed', 'artwork', p_artwork::text,
    concat('featured ', coalesce(p_featured::text, '–'), ' · trending ', coalesce(p_trending::text, '–')));
end;
$$;

create function public.admin_take_down_artwork(p_artwork uuid, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.artworks;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_note, ''))) < 5 then
    raise exception 'Please write a short reason (the artist will see it).' using errcode = 'AP021';
  end if;
  select * into a from public.artworks where id = p_artwork for update;
  if a.id is null or a.status <> 'published' then
    raise exception 'Only live artworks can be taken down.' using errcode = 'AP022';
  end if;
  update public.artworks
  set status = 'changes_requested', review_reasons = array['other'], review_note = trim(p_note),
      featured_rank = null, trending_rank = null, decided_at = now()
  where id = p_artwork;
  perform private.log_admin('artwork_taken_down', 'artwork', p_artwork::text, trim(p_note));
end;
$$;

revoke execute on function public.admin_update_commission(numeric, text), public.admin_set_shop_status(uuid, text, text),
  public.admin_set_curation(uuid, int, int), public.admin_take_down_artwork(uuid, text) from public, anon;
grant execute on function public.admin_update_commission(numeric, text), public.admin_set_shop_status(uuid, text, text),
  public.admin_set_curation(uuid, int, int), public.admin_take_down_artwork(uuid, text) to authenticated;
