-- =============================================================================
-- Stage 10d · Commission records, monthly settlement, overdue rules
-- (D8, D44, D49, D50)
--
-- Plain-language guide:
--   * Online orders: the commission is kept back automatically (nothing to do).
--   * Cash on Delivery: the artist collects the cash, so each month they owe
--     the commission on COD orders DELIVERED that month (Pakistan time).
--   * On the 1st, last month's orders become a statement, due on the 10th (D49).
--   * The artist pays (Easypaisa or the online payment link, D50) and enters
--     the reference; the admin checks it and marks it settled (or "not found").
--   * Overdue (D44): 30+ days after the due date that artist's pieces stop
--     offering COD; 60+ days the shop is paused. Both lift automatically once
--     the statement is settled, waived or given a later due date.
--   * Housekeeping runs inside tidy_orders (before order and earnings pages).
-- =============================================================================

-- system actions (automatic pauses) are logged without an admin
alter table public.admin_actions alter column admin_id drop not null;

alter table public.artist_profiles
  add column cod_blocked boolean not null default false,
  add column paused_for_commission boolean not null default false;

create type public.statement_status as enum ('open', 'submitted', 'settled', 'waived');

create table public.commission_statements (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artist_profiles (id) on delete restrict,
  month date not null check (extract(day from month) = 1),
  cod_orders integer not null default 0,
  cod_sales integer not null default 0,          -- pieces only, shipping excluded
  commission_pkr integer not null default 0,
  due_date date not null,
  status public.statement_status not null default 'open',
  paid_method text check (paid_method in ('easypaisa', 'online_link', 'bank', 'other')),
  paid_reference text check (char_length(paid_reference) <= 80),
  submitted_at timestamptz,
  settled_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null,
  admin_note text check (char_length(admin_note) <= 300),
  created_at timestamptz not null default now(),
  unique (artist_id, month)
);
create index commission_statements_status_idx on public.commission_statements (status, due_date);

alter table public.orders add column statement_id uuid references public.commission_statements (id) on delete set null;
create index orders_statement_idx on public.orders (statement_id);

alter table public.commission_statements enable row level security;
create policy "statements: own artist or admin" on public.commission_statements
  for select to authenticated using (private.is_order_artist(artist_id) or (select private.is_admin()));
grant select on public.commission_statements to authenticated;

-- Where artists send the commission (D50). Only approved artists and admins can read it.
create table public.payment_details (
  id integer primary key default 1 check (id = 1),
  easypaisa_number text check (easypaisa_number is null or easypaisa_number ~ '^\+923([0-4][0-9]|55)[0-9]{7}$'),
  easypaisa_name text check (char_length(easypaisa_name) <= 80),
  pay_link_url text check (pay_link_url is null or (pay_link_url ~ '^https://[^[:space:]]+$' and char_length(pay_link_url) <= 300)),
  pay_link_label text check (char_length(pay_link_label) <= 60),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.payment_details (id) values (1);
alter table public.payment_details enable row level security;
create policy "payment details: artists and admins" on public.payment_details
  for select to authenticated using (
    (select private.is_admin())
    or exists (select 1 from public.artist_profiles p
               where p.user_id = (select auth.uid()) and p.verification_status in ('approved', 'suspended'))
  );
grant select on public.payment_details to authenticated;

-- ---------- housekeeping -----------------------------------------------------------

create function private.karachi_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Karachi')::date;
$$;

-- Turn finished months' delivered COD orders into statements.
create function private.build_statements() returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_id uuid;
begin
  for r in
    select o.artist_id, date_trunc('month', o.delivered_at at time zone 'Asia/Karachi')::date as m
      from public.orders o
     where o.payment_method = 'cod' and o.status = 'delivered' and o.statement_id is null
       and (o.delivered_at at time zone 'Asia/Karachi') < date_trunc('month', now() at time zone 'Asia/Karachi')
     group by 1, 2
  loop
    insert into public.commission_statements (artist_id, month, due_date)
    values (r.artist_id, r.m, (r.m + interval '1 month' + interval '9 days')::date)
    on conflict (artist_id, month) do nothing;
    select id into v_id from public.commission_statements where artist_id = r.artist_id and month = r.m;
    update public.orders o set statement_id = v_id
     where o.artist_id = r.artist_id and o.payment_method = 'cod' and o.status = 'delivered' and o.statement_id is null
       and date_trunc('month', o.delivered_at at time zone 'Asia/Karachi')::date = r.m;
    update public.commission_statements s
       set cod_orders = x.n, cod_sales = x.sales, commission_pkr = x.c
      from (select count(*)::int as n, coalesce(sum(subtotal), 0)::int as sales, coalesce(sum(commission_pkr), 0)::int as c
              from public.orders where statement_id = v_id) x
     where s.id = v_id;
  end loop;
end;
$$;

-- D44: 30+ days late → no COD; 60+ days late → shop paused. Lifted automatically.
create function private.enforce_overdue() returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := private.karachi_today();
  r record;
begin
  update public.artist_profiles p
     set cod_blocked = x.blocked
    from (select a.id, exists (select 1 from public.commission_statements s
                                where s.artist_id = a.id and s.status = 'open' and s.due_date < today - 30) as blocked
            from public.artist_profiles a) x
   where x.id = p.id and p.cod_blocked is distinct from x.blocked;

  for r in
    select a.id from public.artist_profiles a
     where a.verification_status = 'approved'
       and exists (select 1 from public.commission_statements s
                    where s.artist_id = a.id and s.status = 'open' and s.due_date < today - 60)
  loop
    update public.artist_profiles set verification_status = 'suspended', paused_for_commission = true where id = r.id;
    insert into public.admin_actions (admin_id, action, target_type, target_id, note)
    values (null, 'shop_paused', 'artist', r.id::text, 'Automatic: commission more than 60 days overdue');
  end loop;

  for r in
    select a.id from public.artist_profiles a
     where a.paused_for_commission
       and not exists (select 1 from public.commission_statements s
                        where s.artist_id = a.id and s.status = 'open' and s.due_date < today - 60)
  loop
    update public.artist_profiles
       set verification_status = case when verification_status = 'suspended' then 'approved' else verification_status end,
           paused_for_commission = false
     where id = r.id;
    insert into public.admin_actions (admin_id, action, target_type, target_id, note)
    values (null, 'shop_restored', 'artist', r.id::text, 'Automatic: overdue commission cleared');
  end loop;
end;
$$;

create or replace function private.tidy_orders() returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  perform private.release_expired_checkouts();
  for r in
    select id from public.orders
     where status = 'placed' and placed_at < now() - interval '3 days'
     for update skip locked
  loop
    perform private.cancel_order(r.id, 'The artist didn''t confirm the order within 3 days.', 'system', null);
  end loop;
  for r in
    select id from public.orders
     where status = 'dispatched' and dispatched_at < now() - interval '14 days'
     for update skip locked
  loop
    update public.orders set status = 'delivered', delivered_at = now(), delivered_by = 'system' where id = r.id;
    insert into public.order_events (order_id, status, note)
    values (r.id, 'delivered', 'Marked delivered automatically 14 days after dispatch');
  end loop;
  perform private.build_statements();
  perform private.enforce_overdue();
end;
$$;

revoke execute on function private.karachi_today(), private.build_statements(), private.enforce_overdue()
  from public, anon, authenticated;

-- ---------- artist: "I've paid" ------------------------------------------------------

create function public.artist_submit_commission(p_statement uuid, p_method text, p_reference text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  s public.commission_statements;
  v_ref text := nullif(btrim(left(coalesce(p_reference, ''), 80)), '');
begin
  select * into s from public.commission_statements where id = p_statement for update;
  if s.id is null or not private.is_order_artist(s.artist_id) then
    raise exception 'Statement not found.' using errcode = 'P0002';
  end if;
  if s.status <> 'open' then
    raise exception 'This statement is already %.', s.status using errcode = 'CM001';
  end if;
  if p_method not in ('easypaisa', 'online_link', 'bank', 'other') then
    raise exception 'Please choose how you paid.' using errcode = '22023';
  end if;
  if v_ref is null or char_length(v_ref) < 4 then
    raise exception 'Please enter the transaction ID or reference.' using errcode = '22023';
  end if;
  update public.commission_statements
     set status = 'submitted', paid_method = p_method, paid_reference = v_ref, submitted_at = now(), admin_note = null
   where id = s.id;
  return 'submitted';
end;
$$;

-- ---------- admin --------------------------------------------------------------------

create function public.admin_decide_commission(
  p_statement uuid, p_decision text, p_note text default null, p_new_due date default null
) returns text language plpgsql security definer set search_path = '' as $$
declare
  s public.commission_statements;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 300)), '');
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into s from public.commission_statements where id = p_statement for update;
  if s.id is null then
    raise exception 'Statement not found.' using errcode = 'P0002';
  end if;

  if p_decision = 'settled' then
    if s.status not in ('open', 'submitted') then
      raise exception 'This statement is already %.', s.status using errcode = 'CM001';
    end if;
    update public.commission_statements
       set status = 'settled', settled_at = now(), decided_by = (select auth.uid()), admin_note = v_note
     where id = s.id;
  elsif p_decision = 'not_found' then
    if s.status <> 'submitted' then
      raise exception 'Only a submitted payment can be marked not found.' using errcode = 'CM001';
    end if;
    if v_note is null then
      raise exception 'Please tell the artist what to check.' using errcode = '22023';
    end if;
    update public.commission_statements
       set status = 'open', decided_by = (select auth.uid()), admin_note = v_note
     where id = s.id;
  elsif p_decision = 'waived' then
    if s.status not in ('open', 'submitted') then
      raise exception 'This statement is already %.', s.status using errcode = 'CM001';
    end if;
    if v_note is null then
      raise exception 'Please write why it is waived.' using errcode = '22023';
    end if;
    update public.commission_statements
       set status = 'waived', settled_at = now(), decided_by = (select auth.uid()), admin_note = v_note
     where id = s.id;
  elsif p_decision = 'extend' then
    if s.status not in ('open', 'submitted') then
      raise exception 'This statement is already %.', s.status using errcode = 'CM001';
    end if;
    if p_new_due is null or p_new_due <= s.due_date then
      raise exception 'Pick a due date later than the current one.' using errcode = '22023';
    end if;
    update public.commission_statements
       set due_date = p_new_due, decided_by = (select auth.uid()), admin_note = coalesce(v_note, admin_note)
     where id = s.id;
  else
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;

  perform private.log_admin('commission_' || p_decision, 'statement', s.id::text,
    concat(to_char(s.month, 'Mon YYYY'), ' · ', s.commission_pkr, ' PKR',
           case when p_decision = 'extend' then ' · new due ' || p_new_due end,
           case when v_note is not null then ' · ' || v_note end));
  perform private.enforce_overdue();
  return p_decision;
end;
$$;

create function public.admin_update_cod_limit(p_max integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  old integer;
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_max is null or p_max < 1000 or p_max > 500000 then
    raise exception 'The limit must be between Rs 1,000 and Rs 500,000.' using errcode = '22023';
  end if;
  select cod_max_pkr into old from public.platform_settings where id = 1 for update;
  update public.platform_settings set cod_max_pkr = p_max, updated_by = (select auth.uid()) where id = 1;
  perform private.log_admin('cod_limit_changed', 'settings', '1', concat(old, ' → ', p_max, ' PKR'));
end;
$$;

create function public.admin_update_payment_details(
  p_easypaisa_number text, p_easypaisa_name text, p_link_url text, p_link_label text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  update public.payment_details
     set easypaisa_number = nullif(btrim(coalesce(p_easypaisa_number, '')), ''),
         easypaisa_name = nullif(btrim(coalesce(p_easypaisa_name, '')), ''),
         pay_link_url = nullif(btrim(coalesce(p_link_url, '')), ''),
         pay_link_label = nullif(btrim(coalesce(p_link_label, '')), ''),
         updated_by = (select auth.uid())
   where id = 1;
  perform private.log_admin('payment_details_changed', 'settings', '1', null);
end;
$$;

revoke execute on function public.artist_submit_commission(uuid, text, text),
  public.admin_decide_commission(uuid, text, text, date), public.admin_update_cod_limit(integer),
  public.admin_update_payment_details(text, text, text, text) from public, anon;
grant execute on function public.artist_submit_commission(uuid, text, text),
  public.admin_decide_commission(uuid, text, text, date), public.admin_update_cod_limit(integer),
  public.admin_update_payment_details(text, text, text, text) to authenticated;
