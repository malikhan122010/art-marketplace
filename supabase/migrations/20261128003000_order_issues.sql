-- =============================================================================
-- Stage 11d · Problem reports and refunds (D10)
--
-- Plain-language guide:
--   * Within 3 days of delivery the buyer can report a piece as DAMAGED or
--     NOT AS DESCRIBED, with at least one photo (private bucket issue-photos).
--   * The artist responds: "Agree, send it back" or "I disagree" (with why).
--   * If they disagree, the admin decides: refund (after return) or reject.
--   * Agreed / approved → the buyer sends the piece back and enters the
--     courier + tracking number → the artist (or admin) confirms it arrived →
--     the buyer is refunded in full (recorded; for Cash on Delivery the artist
--     returns the cash, for online payments we refund).
--   * One report per order. Every step is written to issue_events.
--   * Refunded orders are left out of the monthly commission statement.
-- =============================================================================

create type public.issue_status as enum ('open', 'disputed', 'return_requested', 'returning', 'refunded', 'rejected', 'withdrawn');

create table public.order_issues (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  buyer_id uuid not null references auth.users (id) on delete cascade,
  artist_id uuid not null references public.artist_profiles (id) on delete cascade,
  reason text not null check (reason in ('damaged', 'not_as_described')),
  details text not null check (char_length(details) between 20 and 1500),
  photo_paths text[] not null check (cardinality(photo_paths) between 1 and 4),
  status public.issue_status not null default 'open',
  artist_response text check (char_length(artist_response) <= 1000),
  admin_note text check (char_length(admin_note) <= 1000),
  return_courier text check (char_length(return_courier) <= 60),
  return_tracking text check (char_length(return_tracking) <= 80),
  refund_pkr integer,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_issues_artist_idx on public.order_issues (artist_id, status);
create index order_issues_status_idx on public.order_issues (status, created_at);
create trigger order_issues_updated_at before update on public.order_issues
  for each row execute function public.set_updated_at();

create table public.issue_events (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.order_issues (id) on delete cascade,
  role text not null check (role in ('buyer', 'artist', 'admin', 'system')),
  body text not null check (char_length(body) <= 1200),
  at timestamptz not null default now()
);
create index issue_events_issue_idx on public.issue_events (issue_id, at);

alter table public.order_issues enable row level security;
alter table public.issue_events enable row level security;
create policy "issues: buyer, artist or admin" on public.order_issues
  for select to authenticated
  using (buyer_id = (select auth.uid()) or private.is_order_artist(artist_id) or (select private.is_admin()));
create policy "issue events: with the issue" on public.issue_events
  for select to authenticated
  using (exists (select 1 from public.order_issues i where i.id = issue_id
                 and (i.buyer_id = (select auth.uid()) or private.is_order_artist(i.artist_id) or (select private.is_admin()))));
grant select on public.order_issues, public.issue_events to authenticated;

-- ---------- private photos -------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issue-photos', 'issue-photos', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function private.can_see_issue_file(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) = (select auth.uid())::text
      or (select private.is_admin())
      or exists (select 1 from public.order_issues i
                  where p_name = any (i.photo_paths)
                    and (i.buyer_id = (select auth.uid()) or private.is_order_artist(i.artist_id)));
$$;
grant execute on function private.can_see_issue_file(text) to authenticated;
revoke execute on function private.can_see_issue_file(text) from public, anon;

create policy "issue photos: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'issue-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "issue photos: people on the issue read" on storage.objects
  for select to authenticated
  using (bucket_id = 'issue-photos' and private.can_see_issue_file(name));

create function private.issue_note(p_issue uuid, p_role text, p_body text) returns void
language sql security definer set search_path = '' as $$
  insert into public.issue_events (issue_id, role, body) values (p_issue, p_role, left(p_body, 1200));
$$;
revoke execute on function private.issue_note(uuid, text, text) from public, anon, authenticated;

-- ---------- buyer: report -----------------------------------------------------------------
create function public.report_order_issue(p_order uuid, p_reason text, p_details text, p_photos text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  o public.orders;
  v_details text := btrim(coalesce(p_details, ''));
  v_photo text;
  v_id uuid;
begin
  select * into o from public.orders where id = p_order and buyer_id = me for update;
  if o.id is null then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if o.status <> 'delivered' then
    raise exception 'You can report a problem once the order is delivered.' using errcode = 'IS001';
  end if;
  if o.delivered_at < now() - interval '3 days' then
    raise exception 'Problems must be reported within 3 days of delivery. Please contact us if something is wrong.' using errcode = 'IS002';
  end if;
  if exists (select 1 from public.order_issues where order_id = o.id) then
    raise exception 'A problem has already been reported for this order.' using errcode = 'IS003';
  end if;
  if p_reason not in ('damaged', 'not_as_described') then
    raise exception 'Please choose what went wrong.' using errcode = '22023';
  end if;
  if char_length(v_details) < 20 or char_length(v_details) > 1500 then
    raise exception 'Please describe the problem (20 to 1,500 characters).' using errcode = '22023';
  end if;
  if coalesce(cardinality(p_photos), 0) < 1 or cardinality(p_photos) > 4 then
    raise exception 'Please add 1 to 4 photos showing the problem.' using errcode = '22023';
  end if;
  foreach v_photo in array p_photos loop
    if v_photo !~ '^[0-9a-f-]{36}/issues/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
       or split_part(v_photo, '/', 1) <> me::text
       or not exists (select 1 from storage.objects s where s.bucket_id = 'issue-photos' and s.name = v_photo) then
      raise exception 'A photo wasn''t accepted. Please upload it again.' using errcode = '22023';
    end if;
  end loop;
  insert into public.order_issues (order_id, buyer_id, artist_id, reason, details, photo_paths)
  values (o.id, me, o.artist_id, p_reason, v_details, p_photos)
  returning id into v_id;
  perform private.issue_note(v_id, 'buyer',
    case when p_reason = 'damaged' then 'Reported: arrived damaged' else 'Reported: not as described' end);
  insert into public.order_events (order_id, status, note, by_user)
  values (o.id, 'issue', 'Problem reported: ' || replace(p_reason, '_', ' '), me);
  return v_id;
end;
$$;

-- ---------- artist: agree or disagree -----------------------------------------------------
create function public.artist_respond_issue(p_issue uuid, p_agree boolean, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  i public.order_issues;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 1000)), '');
begin
  select * into i from public.order_issues where id = p_issue for update;
  if i.id is null or not private.is_order_artist(i.artist_id) then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  if i.status <> 'open' then
    raise exception 'This report has already been answered.' using errcode = 'IS010';
  end if;
  if not p_agree and (v_note is null or char_length(v_note) < 10) then
    raise exception 'Please explain why you disagree (our team will read it).' using errcode = '22023';
  end if;
  update public.order_issues
     set status = case when p_agree then 'return_requested' else 'disputed' end::public.issue_status,
         artist_response = v_note
   where id = i.id;
  perform private.issue_note(i.id, 'artist',
    case when p_agree then 'Agreed: please send the piece back for a full refund' else 'Disagreed: ' || v_note end
    || case when p_agree and v_note is not null then ' · ' || v_note else '' end);
  return case when p_agree then 'return_requested' else 'disputed' end;
end;
$$;

-- ---------- admin: decide a dispute (or step in at any time) ------------------------------
create function public.admin_decide_issue(p_issue uuid, p_decision text, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  i public.order_issues;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 1000)), '');
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into i from public.order_issues where id = p_issue for update;
  if i.id is null then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  if i.status not in ('open', 'disputed') then
    raise exception 'This report is already %.', i.status using errcode = 'IS010';
  end if;
  if p_decision not in ('refund', 'reject') then
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;
  if v_note is null then
    raise exception 'Please write a short note (both sides see it).' using errcode = '22023';
  end if;
  update public.order_issues
     set status = case when p_decision = 'refund' then 'return_requested' else 'rejected' end::public.issue_status,
         admin_note = v_note
   where id = i.id;
  perform private.issue_note(i.id, 'admin',
    case when p_decision = 'refund' then 'Our team decided: return the piece for a full refund. ' else 'Our team decided: no refund. ' end || v_note);
  perform private.log_admin('issue_' || p_decision, 'issue', i.id::text, v_note);
  return p_decision;
end;
$$;

-- ---------- buyer: sent back / withdraw ---------------------------------------------------
create function public.buyer_issue_action(p_issue uuid, p_action text, p_courier text default null, p_tracking text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  i public.order_issues;
  v_courier text := nullif(btrim(left(coalesce(p_courier, ''), 60)), '');
  v_tracking text := nullif(btrim(left(coalesce(p_tracking, ''), 80)), '');
begin
  select * into i from public.order_issues where id = p_issue and buyer_id = (select auth.uid()) for update;
  if i.id is null then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  if p_action = 'returned' then
    if i.status <> 'return_requested' then
      raise exception 'There''s no return to send yet.' using errcode = 'IS010';
    end if;
    if v_courier is null or v_tracking is null then
      raise exception 'Please enter the courier and the tracking number.' using errcode = '22023';
    end if;
    update public.order_issues set status = 'returning', return_courier = v_courier, return_tracking = v_tracking where id = i.id;
    perform private.issue_note(i.id, 'buyer', 'Sent the piece back: ' || v_courier || ' · tracking ' || v_tracking);
  elsif p_action = 'withdraw' then
    if i.status not in ('open', 'disputed', 'return_requested') then
      raise exception 'This report can''t be withdrawn now.' using errcode = 'IS010';
    end if;
    update public.order_issues set status = 'withdrawn' where id = i.id;
    perform private.issue_note(i.id, 'buyer', 'Withdrew the report');
  else
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  return p_action;
end;
$$;

-- ---------- artist or admin: the piece came back → refund --------------------------------
create function public.confirm_issue_return(p_issue uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  i public.order_issues;
  o public.orders;
  v_role text;
begin
  select * into i from public.order_issues where id = p_issue for update;
  if i.id is null then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  v_role := case when private.is_admin() then 'admin' when private.is_order_artist(i.artist_id) then 'artist' end;
  if v_role is null then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;
  if i.status <> 'returning' then
    raise exception 'The buyer hasn''t sent the piece back yet.' using errcode = 'IS010';
  end if;
  select * into o from public.orders where id = i.order_id for update;
  update public.order_issues set status = 'refunded', refund_pkr = o.total, refunded_at = now() where id = i.id;
  update public.orders set refunded_at = now() where id = o.id;
  perform private.issue_note(i.id, v_role,
    concat('The piece arrived back. Refund of Rs ', o.total, ' ',
           case when o.payment_method = 'cod' then '(the artist returns the cash to the buyer)' else '(refunded to the buyer''s online payment, test)' end));
  insert into public.order_events (order_id, status, note, by_user)
  values (o.id, 'refunded', 'Refunded in full after return: ' || o.total || ' PKR', (select auth.uid()));
  if v_role = 'admin' then
    perform private.log_admin('issue_refunded', 'issue', i.id::text, null);
  end if;
  return 'refunded';
end;
$$;

-- refunded orders don't count towards the monthly commission
create or replace function private.build_statements() returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_id uuid;
begin
  for r in
    select o.artist_id, date_trunc('month', o.delivered_at at time zone 'Asia/Karachi')::date as m
      from public.orders o
     where o.payment_method = 'cod' and o.status = 'delivered' and o.statement_id is null and o.refunded_at is null
       and not exists (select 1 from public.order_issues x where x.order_id = o.id and x.status in ('open', 'disputed', 'return_requested', 'returning'))
       and (o.delivered_at at time zone 'Asia/Karachi') < date_trunc('month', now() at time zone 'Asia/Karachi')
     group by 1, 2
  loop
    insert into public.commission_statements (artist_id, month, due_date)
    values (r.artist_id, r.m, (r.m + interval '1 month' + interval '9 days')::date)
    on conflict (artist_id, month) do nothing;
    select id into v_id from public.commission_statements where artist_id = r.artist_id and month = r.m;
    update public.orders o set statement_id = v_id
     where o.artist_id = r.artist_id and o.payment_method = 'cod' and o.status = 'delivered' and o.statement_id is null
       and o.refunded_at is null
       and not exists (select 1 from public.order_issues x where x.order_id = o.id and x.status in ('open', 'disputed', 'return_requested', 'returning'))
       and date_trunc('month', o.delivered_at at time zone 'Asia/Karachi')::date = r.m;
    update public.commission_statements s
       set cod_orders = x.n, cod_sales = x.sales, commission_pkr = x.c
      from (select count(*)::int as n, coalesce(sum(subtotal), 0)::int as sales, coalesce(sum(commission_pkr), 0)::int as c
              from public.orders where statement_id = v_id) x
     where s.id = v_id;
  end loop;
end;
$$;

revoke execute on function public.report_order_issue(uuid, text, text, text[]), public.artist_respond_issue(uuid, boolean, text),
  public.admin_decide_issue(uuid, text, text), public.buyer_issue_action(uuid, text, text, text),
  public.confirm_issue_return(uuid) from public, anon;
grant execute on function public.report_order_issue(uuid, text, text, text[]), public.artist_respond_issue(uuid, boolean, text),
  public.admin_decide_issue(uuid, text, text), public.buyer_issue_action(uuid, text, text, text),
  public.confirm_issue_return(uuid) to authenticated;
