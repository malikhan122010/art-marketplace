-- =============================================================================
-- Stage 12c · Ready for a real payment company (D5, D40)
--
-- Plain-language guide:
--   * platform_settings.payment_mode: 'test' (now) or 'live' (after a payment
--     company approves us). In live mode the pretend "Pay (test)" buttons are
--     switched off: only the payment company can mark something as paid.
--   * The payment company tells our server "paid" or "failed" (a webhook).
--     The server checks the message's signature, then calls
--     confirm_online_payment — which ONLY our server (service role) may run,
--     never a browser.
--   * Every confirmation is written to the payments table, once per provider
--     reference, so a repeated message can't pay twice. The amount must match
--     exactly, otherwise nothing is marked paid and the mismatch is recorded.
-- =============================================================================

alter table public.platform_settings
  add column payment_mode text not null default 'test' check (payment_mode in ('test', 'live'));

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('checkout', 'custom_deposit')),
  target_id uuid not null,               -- the checkout or the custom request
  provider text not null check (char_length(provider) <= 30),
  provider_ref text not null check (char_length(provider_ref) <= 120),
  amount integer not null,
  outcome text not null check (outcome in ('paid', 'failed', 'amount_mismatch', 'ignored')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index payments_target_idx on public.payments (target_id);
alter table public.payments enable row level security;
create policy "payments: admins" on public.payments for select to authenticated using ((select private.is_admin()));
grant select on public.payments to authenticated;

-- ---------- the two ways money can settle, shared by test and real payments ----------
create function private.settle_checkout(p_checkout uuid, p_success boolean, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.checkouts;
begin
  perform private.release_expired_checkouts();
  select * into c from public.checkouts where id = p_checkout for update;
  if c.id is null then
    raise exception 'Payment not found.' using errcode = 'P0002';
  end if;
  if c.payment_status <> 'awaiting' then
    return c.payment_status::text;     -- already paid, failed or expired: nothing changes
  end if;
  if p_success then
    update public.checkouts set payment_status = 'paid', paid_at = now() where id = c.id;
    update public.orders set status = 'placed' where checkout_id = c.id and status = 'awaiting_payment';
    insert into public.order_events (order_id, status, note, by_user)
    select id, 'paid', p_note, (select auth.uid()) from public.orders where checkout_id = c.id;
    return 'paid';
  end if;
  perform private.cancel_checkout_stock(c.id, 'Online payment failed');
  update public.checkouts set payment_status = 'failed' where id = c.id;
  return 'failed';
end;
$$;

create function private.settle_custom_deposit(p_request uuid, p_success boolean, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
begin
  select * into r from public.custom_requests where id = p_request for update;
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status <> 'quoted' then
    return r.status::text;
  end if;
  if not p_success then
    perform private.custom_note(r.id, 'system', 'Deposit payment failed. Nothing was charged.');
    return 'failed';
  end if;
  update public.custom_requests set status = 'accepted', deposit_status = 'paid', deposit_paid_at = now() where id = r.id;
  perform private.custom_note(r.id, 'system', 'Accepted the quote and paid the deposit: Rs ' || r.deposit_pkr || coalesce(' (' || p_note || ')', ''));
  return 'accepted';
end;
$$;
revoke execute on function private.settle_checkout(uuid, boolean, text), private.settle_custom_deposit(uuid, boolean, text)
  from public, anon, authenticated;

-- ---------- the pretend payments now refuse to run in live mode -------------------------
create or replace function public.test_pay(p_checkout uuid, p_success boolean) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if (select payment_mode from public.platform_settings where id = 1) <> 'test' then
    raise exception 'Test payments are switched off.' using errcode = 'PY001';
  end if;
  if not exists (select 1 from public.checkouts where id = p_checkout and buyer_id = (select auth.uid())) then
    raise exception 'Payment not found.' using errcode = 'P0002';
  end if;
  return private.settle_checkout(p_checkout, p_success, 'Paid online (test payment)');
end;
$$;

create or replace function public.test_pay_custom_deposit(p_request uuid, p_success boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.custom_requests;
begin
  if (select payment_mode from public.platform_settings where id = 1) <> 'test' then
    raise exception 'Test payments are switched off.' using errcode = 'PY001';
  end if;
  select * into r from public.custom_requests where id = p_request and buyer_id = (select auth.uid());
  if r.id is null then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status <> 'quoted' then
    raise exception 'There''s no quote waiting for payment.' using errcode = 'CR010';
  end if;
  return private.settle_custom_deposit(p_request, p_success, 'test payment');
end;
$$;

-- ---------- what the payment company's message does (server only) -----------------------
create function public.confirm_online_payment(
  p_kind text, p_target uuid, p_provider text, p_ref text, p_amount integer, p_success boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_due integer;
  v_outcome text;
  v_result text;
begin
  if p_kind not in ('checkout', 'custom_deposit') or coalesce(btrim(p_ref), '') = '' or coalesce(btrim(p_provider), '') = '' then
    raise exception 'Bad payment message.' using errcode = '22023';
  end if;
  -- the same message twice → answer the same, change nothing
  select outcome into v_outcome from public.payments where provider = p_provider and provider_ref = p_ref;
  if v_outcome is not null then
    return 'duplicate:' || v_outcome;
  end if;

  if p_kind = 'checkout' then
    select grand_total into v_due from public.checkouts where id = p_target;
  else
    select deposit_pkr into v_due from public.custom_requests where id = p_target;
  end if;
  if v_due is null then
    raise exception 'Payment not found.' using errcode = 'P0002';
  end if;

  if p_success and p_amount is distinct from v_due then
    insert into public.payments (kind, target_id, provider, provider_ref, amount, outcome, note)
    values (p_kind, p_target, p_provider, p_ref, coalesce(p_amount, 0), 'amount_mismatch', 'Expected Rs ' || v_due);
    return 'amount_mismatch';
  end if;

  v_result := case when p_kind = 'checkout'
                   then private.settle_checkout(p_target, p_success, 'Paid online · ' || p_provider || ' ' || p_ref)
                   else private.settle_custom_deposit(p_target, p_success, p_provider || ' ' || p_ref) end;
  insert into public.payments (kind, target_id, provider, provider_ref, amount, outcome, note)
  values (p_kind, p_target, p_provider, p_ref, coalesce(p_amount, 0),
          case when not p_success then 'failed' when v_result in ('paid', 'accepted') then 'paid' else 'ignored' end,
          case when p_success and v_result not in ('paid', 'accepted') then 'Arrived when already ' || v_result end);
  return v_result;
end;
$$;
revoke execute on function public.confirm_online_payment(text, uuid, text, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.confirm_online_payment(text, uuid, text, text, integer, boolean) to service_role;
