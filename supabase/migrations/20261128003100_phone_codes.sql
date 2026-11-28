-- =============================================================================
-- Stage 12a · Phone codes before the first Cash on Delivery order (D6, D28)
--
-- Plain-language guide:
--   * Before paying cash on delivery, the buyer confirms the delivery mobile
--     with a 6-digit code — once per number (verified_phones remembers it).
--     Online payments never need it.
--   * Codes are stored only as a fingerprint (hash), expire after 10 minutes
--     and allow 5 tries. Limits: one new code per number per minute, 5 per
--     hour per person, 10 per day per number.
--   * platform_settings.sms_mode = 'test' (now): the code is shown on screen
--     instead of being sent. 'live' (at launch): the code is never returned
--     to the browser; the SMS company sends it (connected in a later step).
--   * place_order and custom_place_order refuse COD for an unconfirmed number.
-- =============================================================================

alter table public.platform_settings
  add column sms_mode text not null default 'test' check (sms_mode in ('test', 'live'));

create table public.verified_phones (
  user_id uuid not null references auth.users (id) on delete cascade,
  phone text not null check (phone ~ '^\+923([0-4][0-9]|55)[0-9]{7}$'),
  verified_at timestamptz not null default now(),
  primary key (user_id, phone)
);
alter table public.verified_phones enable row level security;
create policy "verified phones: own" on public.verified_phones
  for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
grant select on public.verified_phones to authenticated;

-- the codes themselves: nobody can read this table, only the functions below
create table private.phone_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  phone text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index phone_codes_user_idx on private.phone_codes (user_id, created_at desc);
create index phone_codes_phone_idx on private.phone_codes (phone, created_at desc);
alter table private.phone_codes enable row level security;
revoke all on private.phone_codes from public, anon, authenticated;

create function private.normalise_pk_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select case when m is null then null else '+92' || m[1] end
    from (select regexp_match(regexp_replace(coalesce(p, ''), '[\s-]', '', 'g'), '^(?:\+92|0092|92|0)?(3(?:[0-4][0-9]|55)[0-9]{7})$') as m) x;
$$;

-- ---------- ask for a code -----------------------------------------------------------------
create function public.request_phone_code(p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v_phone text := private.normalise_pk_phone(p_phone);
  v_code text;
  v_id uuid;
  v_mode text;
begin
  if me is null then
    raise exception 'Please log in.' using errcode = '28000';
  end if;
  if v_phone is null then
    raise exception 'Enter a Pakistani mobile number, e.g. 0300 1234567.' using errcode = '22023';
  end if;
  if exists (select 1 from public.verified_phones where user_id = me and phone = v_phone) then
    return jsonb_build_object('status', 'already_verified');
  end if;
  if exists (select 1 from private.phone_codes where phone = v_phone and user_id = me and created_at > now() - interval '60 seconds') then
    raise exception 'Please wait a minute before asking for a new code.' using errcode = 'PH001';
  end if;
  if (select count(*) from private.phone_codes where user_id = me and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many codes requested. Please try again in an hour.' using errcode = 'PH002';
  end if;
  if (select count(*) from private.phone_codes where phone = v_phone and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Too many codes for this number today. Please try again tomorrow.' using errcode = 'PH002';
  end if;

  -- a random 6-digit code from a secure random source
  v_code := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  v_id := gen_random_uuid();
  insert into private.phone_codes (id, user_id, phone, code_hash, expires_at)
  values (v_id, me, v_phone, encode(extensions.digest(v_code || ':' || v_id::text, 'sha256'), 'hex'), now() + interval '10 minutes');

  select sms_mode into v_mode from public.platform_settings where id = 1;
  if v_mode = 'test' then
    return jsonb_build_object('status', 'sent', 'mode', 'test', 'phone', v_phone, 'test_code', v_code);
  end if;
  -- live: the code is sent by the SMS company, never returned to the browser
  return jsonb_build_object('status', 'sent', 'mode', 'live', 'phone', v_phone);
end;
$$;

-- ---------- check a code -------------------------------------------------------------------
create function public.verify_phone_code(p_phone text, p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v_phone text := private.normalise_pk_phone(p_phone);
  c private.phone_codes;
begin
  if me is null then
    raise exception 'Please log in.' using errcode = '28000';
  end if;
  if v_phone is null then
    raise exception 'Enter a Pakistani mobile number, e.g. 0300 1234567.' using errcode = '22023';
  end if;
  if exists (select 1 from public.verified_phones where user_id = me and phone = v_phone) then
    return 'verified';
  end if;
  select * into c from private.phone_codes
   where user_id = me and phone = v_phone and consumed_at is null
   order by created_at desc limit 1 for update;
  if c.id is null or c.expires_at < now() then
    raise exception 'That code has expired. Please ask for a new one.' using errcode = 'PH003';
  end if;
  if c.attempts >= 5 then
    raise exception 'Too many wrong tries. Please ask for a new code.' using errcode = 'PH004';
  end if;
  if coalesce(btrim(p_code), '') !~ '^[0-9]{6}$'
     or encode(extensions.digest(btrim(p_code) || ':' || c.id::text, 'sha256'), 'hex') <> c.code_hash then
    update private.phone_codes set attempts = attempts + 1 where id = c.id;
    raise exception 'That code isn''t right. Please check and try again.' using errcode = 'PH005';
  end if;
  update private.phone_codes set consumed_at = now() where id = c.id;
  insert into public.verified_phones (user_id, phone) values (me, v_phone) on conflict do nothing;
  -- the account's own number counts as confirmed too
  update public.profiles set phone = coalesce(phone, v_phone) where id = me;
  update public.profiles set phone_verified = true where id = me and phone = v_phone;
  return 'verified';
end;
$$;

-- a changed profile number is "confirmed" only if that number was confirmed before
create or replace function public.profiles_phone_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.phone is distinct from old.phone then
    new.phone_verified := exists (select 1 from public.verified_phones v where v.user_id = new.id and v.phone = new.phone);
  end if;
  return new;
end;
$$;

revoke execute on function private.normalise_pk_phone(text) from public, anon, authenticated;
revoke execute on function public.request_phone_code(text), public.verify_phone_code(text, text) from public, anon;
grant execute on function public.request_phone_code(text), public.verify_phone_code(text, text) to authenticated;
