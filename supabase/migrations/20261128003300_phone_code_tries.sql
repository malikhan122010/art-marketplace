-- =============================================================================
-- Stage 12a · Fix: wrong codes weren't counted, because raising an error also
-- undid the "one more try" update. A wrong code now returns 'wrong' (or
-- 'locked' on the 5th) instead of an error, so the 5-try limit works.
-- =============================================================================

create or replace function public.verify_phone_code(p_phone text, p_code text) returns text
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
    -- count the wrong try (an error here would undo the count, so answer instead)
    update private.phone_codes set attempts = attempts + 1 where id = c.id;
    return case when c.attempts + 1 >= 5 then 'locked' else 'wrong' end;
  end if;
  update private.phone_codes set consumed_at = now() where id = c.id;
  insert into public.verified_phones (user_id, phone) values (me, v_phone) on conflict do nothing;
  -- the account's own number counts as confirmed too
  update public.profiles set phone = coalesce(phone, v_phone) where id = me;
  update public.profiles set phone_verified = true where id = me and phone = v_phone;
  return 'verified';
end;
$$;
