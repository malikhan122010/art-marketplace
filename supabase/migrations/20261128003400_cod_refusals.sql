-- =============================================================================
-- Stage 12b · Refused Cash on Delivery parcels (D53)
--
-- Plain-language guide:
--   * When an artist reports a COD parcel as refused, a refusal record is
--     made for the delivery phone number (status 'reported').
--   * The admin checks it: 'confirmed' (a real refusal) or 'dismissed'
--     (e.g. the courier's fault, wrong address by the artist).
--   * 3 confirmed refusals on one number → that number can only pay online.
--     One refusal alone never punishes.
--   * The admin can reset a number: its confirmed refusals become 'cleared'
--     (kept for history) and Cash on Delivery works again.
-- =============================================================================

create table public.cod_refusals (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  phone text not null,
  buyer_id uuid references auth.users (id) on delete set null,
  artist_id uuid not null references public.artist_profiles (id) on delete cascade,
  amount integer not null,
  artist_note text check (char_length(artist_note) <= 400),
  status text not null default 'reported' check (status in ('reported', 'confirmed', 'dismissed', 'cleared')),
  admin_note text check (char_length(admin_note) <= 400),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index cod_refusals_phone_idx on public.cod_refusals (phone, status);
create index cod_refusals_status_idx on public.cod_refusals (status, created_at);

alter table public.cod_refusals enable row level security;
create policy "cod refusals: admins" on public.cod_refusals
  for select to authenticated using ((select private.is_admin()));
grant select on public.cod_refusals to authenticated;

-- is Cash on Delivery switched off for this number?
create function private.cod_phone_blocked(p_phone text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.cod_refusals r where r.phone = p_phone and r.status = 'confirmed') >= 3;
$$;
revoke execute on function private.cod_phone_blocked(text) from public, anon, authenticated;

-- for the checkout page: which of my numbers can't use COD (only my own confirmed numbers)
create function public.my_cod_blocked_phones() returns setof text
language sql stable security definer set search_path = '' as $$
  select v.phone from public.verified_phones v
   where v.user_id = (select auth.uid()) and private.cod_phone_blocked(v.phone);
$$;
revoke execute on function public.my_cod_blocked_phones() from public, anon;
grant execute on function public.my_cod_blocked_phones() to authenticated;

-- an order reported as refused makes a refusal record
create function private.record_cod_refusal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'refused' and old.status is distinct from 'refused' and new.payment_method = 'cod' then
    insert into public.cod_refusals (order_id, phone, buyer_id, artist_id, amount, artist_note)
    values (new.id, new.ship_phone, new.buyer_id, new.artist_id, new.total - new.deposit_pkr,
            nullif(regexp_replace(coalesce(new.cancel_reason, ''), '^Parcel refused: ', ''), ''))
    on conflict (order_id) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function private.record_cod_refusal() from public, anon, authenticated;
create trigger orders_record_cod_refusal after update of status on public.orders
  for each row execute function private.record_cod_refusal();

-- ---------- admin ---------------------------------------------------------------------
create function public.admin_review_refusal(p_refusal uuid, p_confirm boolean, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.cod_refusals;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 400)), '');
  v_count int;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into r from public.cod_refusals where id = p_refusal for update;
  if r.id is null then
    raise exception 'Refusal not found.' using errcode = 'P0002';
  end if;
  if r.status <> 'reported' then
    raise exception 'This refusal has already been reviewed.' using errcode = 'CD001';
  end if;
  if not p_confirm and v_note is null then
    raise exception 'Please write why it is dismissed.' using errcode = '22023';
  end if;
  update public.cod_refusals
     set status = case when p_confirm then 'confirmed' else 'dismissed' end, admin_note = v_note, reviewed_at = now()
   where id = r.id;
  select count(*) into v_count from public.cod_refusals where phone = r.phone and status = 'confirmed';
  perform private.log_admin(case when p_confirm then 'refusal_confirmed' else 'refusal_dismissed' end, 'phone', r.phone,
    concat(case when p_confirm then v_count || ' confirmed for this number' else '' end,
           case when v_note is not null then case when p_confirm then ' · ' else '' end || v_note end));
  return case when p_confirm then 'confirmed:' || v_count else 'dismissed' end;
end;
$$;

create function public.admin_reset_cod_phone(p_phone text, p_note text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 400)), '');
  v_n int;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if v_note is null then
    raise exception 'Please write a short reason for the reset.' using errcode = '22023';
  end if;
  update public.cod_refusals
     set status = 'cleared', admin_note = coalesce(admin_note || ' · ', '') || 'Reset: ' || v_note, reviewed_at = now()
   where phone = p_phone and status = 'confirmed';
  get diagnostics v_n = row_count;
  perform private.log_admin('cod_phone_reset', 'phone', p_phone, v_note);
  return v_n;
end;
$$;

revoke execute on function public.admin_review_refusal(uuid, boolean, text), public.admin_reset_cod_phone(text, text) from public, anon;
grant execute on function public.admin_review_refusal(uuid, boolean, text), public.admin_reset_cod_phone(text, text) to authenticated;
