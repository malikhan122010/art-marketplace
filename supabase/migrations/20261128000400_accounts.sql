-- =============================================================================
-- Stage 7c · Accounts
-- A changed phone number is no longer "verified": it has to pass the SMS
-- check again (D28). People can't set the verified mark themselves (see the
-- column permissions in 20261128000100_catalog.sql).
-- =============================================================================

create function public.profiles_phone_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.phone is distinct from old.phone then
    new.phone_verified := false;
  end if;
  return new;
end;
$$;

create trigger profiles_phone_changed before update of phone on public.profiles
  for each row execute function public.profiles_phone_changed();

revoke execute on function public.profiles_phone_changed() from public, anon, authenticated;
