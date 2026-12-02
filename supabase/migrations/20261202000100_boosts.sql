-- =====================================================================================
-- 2% COMMISSION (D74) and PAID BOOSTS (D75), owner decision 2 Dec 2026.
--
--  * The commission drops from 5% to 2% of the piece price. Orders already placed keep
--    the rate they were placed with (every order stores its own commission snapshot).
--  * Boosts: an artist pays the gallery on Easypaisa (Rs 500 for 7 days by default),
--    enters the transaction ID, and an admin checks it and approves. While a boost
--    runs, the piece shows first in its category and on Explore with a "Promoted" tag.
--    No limit on how many pieces can be promoted at once.
--
--  Writes only through the functions below:
--    artist_request_boost(artwork, reference)   – artist, own published piece
--    admin_decide_boost(boost, approve|reject, note)
--    admin_update_boost_settings(price, days)
-- =====================================================================================

-- ---------- commission 5% → 2% ---------------------------------------------------------
update public.platform_settings set commission_rate = 0.02 where id = 1;
alter table public.platform_settings alter column commission_rate set default 0.02;
insert into public.admin_actions (admin_id, action, target_type, target_id, note)
values (null, 'commission_changed', 'settings', '1', '5% → 2% (owner decision D74)');

-- ---------- boost settings --------------------------------------------------------------
alter table public.platform_settings
  add column boost_price_pkr integer not null default 500 check (boost_price_pkr between 100 and 100000),
  add column boost_days integer not null default 7 check (boost_days between 1 and 90);

-- the end of a piece's current promotion; the public catalogue reads this
alter table public.artworks add column promoted_until timestamptz;

-- ---------- boost requests ----------------------------------------------------------------
create type public.boost_status as enum ('submitted', 'active', 'rejected');

create table public.artwork_boosts (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  artist_id uuid not null references public.artist_profiles (id) on delete cascade,
  price_pkr integer not null check (price_pkr > 0),
  days integer not null check (days > 0),
  paid_reference text not null check (char_length(paid_reference) between 4 and 80),
  status public.boost_status not null default 'submitted',
  starts_at timestamptz,
  ends_at timestamptz,
  admin_note text check (char_length(admin_note) <= 300),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index artwork_boosts_artist_idx on public.artwork_boosts (artist_id, created_at desc);
create index artwork_boosts_status_idx on public.artwork_boosts (status, created_at);
-- one request waiting for approval per piece at a time
create unique index artwork_boosts_one_waiting on public.artwork_boosts (artwork_id) where status = 'submitted';

alter table public.artwork_boosts enable row level security;
create policy "boosts: own artist or admin" on public.artwork_boosts
  for select to authenticated using (private.is_order_artist(artist_id) or (select private.is_admin()));
grant select on public.artwork_boosts to authenticated;

-- ---------- artist: ask for a boost -----------------------------------------------------
create function public.artist_request_boost(p_artwork uuid, p_reference text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  w public.artworks;
  v_status text;
  v_ref text := nullif(btrim(left(coalesce(p_reference, ''), 80)), '');
  v_price integer;
  v_days integer;
  v_id uuid;
begin
  select * into w from public.artworks where id = p_artwork;
  if w.id is null or not private.is_order_artist(w.artist_id) then
    raise exception 'Piece not found.' using errcode = 'P0002';
  end if;
  select verification_status::text into v_status from public.artist_profiles where id = w.artist_id;
  if v_status <> 'approved' then
    raise exception 'Your shop is paused, so pieces can''t be boosted right now.' using errcode = 'BO001';
  end if;
  if w.status <> 'published' then
    raise exception 'Only pieces that are on sale can be boosted.' using errcode = 'BO001';
  end if;
  if v_ref is null or char_length(v_ref) < 4 then
    raise exception 'Please enter the Easypaisa transaction ID.' using errcode = '22023';
  end if;
  if exists (select 1 from public.artwork_boosts where artwork_id = w.id and status = 'submitted') then
    raise exception 'A boost for this piece is already waiting for approval.' using errcode = 'BO002';
  end if;
  select boost_price_pkr, boost_days into v_price, v_days from public.platform_settings where id = 1;
  insert into public.artwork_boosts (artwork_id, artist_id, price_pkr, days, paid_reference)
  values (w.id, w.artist_id, v_price, v_days, v_ref)
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------- admin: approve or reject ----------------------------------------------------
create function public.admin_decide_boost(p_boost uuid, p_decision text, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  b public.artwork_boosts;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 300)), '');
  v_current timestamptz;
  v_start timestamptz;
  v_end timestamptz;
  v_title text;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into b from public.artwork_boosts where id = p_boost for update;
  if b.id is null then
    raise exception 'Boost not found.' using errcode = 'P0002';
  end if;
  if b.status <> 'submitted' then
    raise exception 'This boost is already %.', b.status using errcode = 'BO001';
  end if;
  select promoted_until, title into v_current, v_title from public.artworks where id = b.artwork_id for update;

  if p_decision = 'approve' then
    -- starts now, or straight after a promotion that is still running
    v_start := greatest(now(), coalesce(v_current, now()));
    v_end := v_start + make_interval(days => b.days);
    update public.artwork_boosts
       set status = 'active', starts_at = v_start, ends_at = v_end, admin_note = v_note,
           decided_by = (select auth.uid()), decided_at = now()
     where id = b.id;
    update public.artworks set promoted_until = v_end where id = b.artwork_id;
  elsif p_decision = 'reject' then
    if v_note is null then
      raise exception 'Please tell the artist why (for example: payment not found).' using errcode = '22023';
    end if;
    update public.artwork_boosts
       set status = 'rejected', admin_note = v_note, decided_by = (select auth.uid()), decided_at = now()
     where id = b.id;
  else
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;

  perform private.log_admin('boost_' || p_decision, 'artwork', b.artwork_id::text,
    concat(v_title, ' · ', b.price_pkr, ' PKR · ', b.days, ' days · ref ', b.paid_reference,
           case when v_note is not null then ' · ' || v_note end));
  return p_decision;
end;
$$;

create function public.admin_update_boost_settings(p_price integer, p_days integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_price integer;
  old_days integer;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_price is null or p_price < 100 or p_price > 100000 then
    raise exception 'The price must be between Rs 100 and Rs 100,000.' using errcode = '22023';
  end if;
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'A boost lasts between 1 and 90 days.' using errcode = '22023';
  end if;
  select boost_price_pkr, boost_days into old_price, old_days from public.platform_settings where id = 1 for update;
  update public.platform_settings
     set boost_price_pkr = p_price, boost_days = p_days, updated_by = (select auth.uid())
   where id = 1;
  perform private.log_admin('boost_settings_changed', 'settings', '1',
    concat(old_price, ' PKR / ', old_days, ' days → ', p_price, ' PKR / ', p_days, ' days'));
end;
$$;

revoke execute on function public.artist_request_boost(uuid, text), public.admin_decide_boost(uuid, text, text),
  public.admin_update_boost_settings(integer, integer) from public, anon;
grant execute on function public.artist_request_boost(uuid, text), public.admin_decide_boost(uuid, text, text),
  public.admin_update_boost_settings(integer, integer) to authenticated;
