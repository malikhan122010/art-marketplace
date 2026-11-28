-- =============================================================================
-- Stage 10c · Following an order through (D45–D48)
--
-- Plain-language guide:
--   * Buyer: cancel until the artist dispatches (online payments refunded in
--     full), or press "I received it" once it's dispatched.
--   * Artist: confirm → dispatch (courier + tracking number) → delivered; or
--     decline with a reason (before dispatch); or report a refused COD parcel.
--   * Housekeeping (tidy_orders): orders the artist hasn't confirmed within
--     3 days are cancelled (D46); dispatched orders nobody marked are marked
--     delivered 14 days after dispatch (D47).
--   * While payments are pretend (D40), a refund is simply recorded.
-- =============================================================================

alter table public.orders
  add column cancelled_by text check (cancelled_by in ('buyer', 'artist', 'system', 'admin')),
  add column refunded_at timestamptz,
  add column delivered_by text check (delivered_by in ('buyer', 'artist', 'system'));

-- Cancel one open order: stock back, refund recorded if it was paid online.
create function private.cancel_order(p_order uuid, p_reason text, p_by text, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  v_paid boolean;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or o.status not in ('awaiting_payment', 'placed', 'confirmed') then
    return;
  end if;
  select c.payment_status = 'paid' into v_paid from public.checkouts c where c.id = o.checkout_id;
  perform private.restore_order_stock(o.id);
  update public.orders
     set status = 'cancelled', cancelled_at = now(), cancel_reason = left(p_reason, 300), cancelled_by = p_by,
         refunded_at = case when o.payment_method = 'online' and v_paid then now() end
   where id = o.id;
  insert into public.order_events (order_id, status, note, by_user)
  values (o.id, 'cancelled', left(p_reason, 500), p_user);
  if o.payment_method = 'online' and v_paid then
    insert into public.order_events (order_id, status, note, by_user)
    values (o.id, 'refunded', 'Refunded in full: ' || o.total || ' PKR (test payment)', p_user);
    -- the whole checkout counts as refunded once none of its orders is still going
    update public.checkouts c set payment_status = 'refunded'
     where c.id = o.checkout_id
       and not exists (select 1 from public.orders x where x.checkout_id = c.id and x.status <> 'cancelled');
  end if;
end;
$$;

create function private.tidy_orders() returns void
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
end;
$$;

revoke execute on function private.cancel_order(uuid, text, text, uuid), private.tidy_orders()
  from public, anon, authenticated;

-- Run the housekeeping before showing order lists (safe for anyone logged in).
create function public.tidy_orders() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Please log in.' using errcode = '28000';
  end if;
  perform private.tidy_orders();
end;
$$;

-- ---------- buyer --------------------------------------------------------------

create function public.buyer_cancel_order(p_order uuid, p_reason text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  perform private.tidy_orders();
  select * into o from public.orders where id = p_order and buyer_id = (select auth.uid()) for update;
  if o.id is null then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if o.status not in ('placed', 'confirmed') then
    raise exception 'This order can no longer be cancelled here (it is %).', o.status using errcode = 'OR010';
  end if;
  perform private.cancel_order(o.id,
    'Cancelled by the buyer' || coalesce(': ' || nullif(btrim(left(p_reason, 200)), ''), ''),
    'buyer', (select auth.uid()));
  return 'cancelled';
end;
$$;

create function public.buyer_confirm_received(p_order uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order and buyer_id = (select auth.uid()) for update;
  if o.id is null then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if o.status <> 'dispatched' then
    raise exception 'Only a dispatched order can be marked received.' using errcode = 'OR010';
  end if;
  update public.orders set status = 'delivered', delivered_at = now(), delivered_by = 'buyer' where id = o.id;
  insert into public.order_events (order_id, status, note, by_user)
  values (o.id, 'delivered', 'The buyer confirmed it arrived', (select auth.uid()));
  return 'delivered';
end;
$$;

-- ---------- artist -------------------------------------------------------------

create function public.artist_order_action(
  p_order uuid, p_action text, p_courier text default null, p_tracking text default null, p_note text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  v_note text := nullif(btrim(left(coalesce(p_note, ''), 300)), '');
  v_courier text := nullif(btrim(left(coalesce(p_courier, ''), 60)), '');
  v_tracking text := nullif(btrim(left(coalesce(p_tracking, ''), 80)), '');
  v_user uuid := (select auth.uid());
begin
  perform private.tidy_orders();
  select * into o from public.orders where id = p_order for update;
  if o.id is null or not private.is_order_artist(o.artist_id) then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  if p_action = 'confirm' then
    if o.status <> 'placed' then
      raise exception 'Only a new order can be confirmed.' using errcode = 'OR010';
    end if;
    update public.orders set status = 'confirmed', confirmed_at = now() where id = o.id;
    insert into public.order_events (order_id, status, note, by_user)
    values (o.id, 'confirmed', coalesce(v_note, 'The artist confirmed the order'), v_user);

  elsif p_action = 'decline' then
    if o.status not in ('placed', 'confirmed') then
      raise exception 'Only an order that hasn''t been dispatched can be declined.' using errcode = 'OR010';
    end if;
    if v_note is null or char_length(v_note) < 5 then
      raise exception 'Please tell the buyer why.' using errcode = '22023';
    end if;
    perform private.cancel_order(o.id, 'Declined by the artist: ' || v_note, 'artist', v_user);

  elsif p_action = 'dispatch' then
    if o.status <> 'confirmed' then
      raise exception 'Confirm the order before dispatching it.' using errcode = 'OR010';
    end if;
    if v_courier is null or v_tracking is null then
      raise exception 'Please enter the courier and the tracking number.' using errcode = '22023';
    end if;
    update public.orders set status = 'dispatched', dispatched_at = now(), courier = v_courier, tracking_number = v_tracking
     where id = o.id;
    insert into public.order_events (order_id, status, note, by_user)
    values (o.id, 'dispatched', v_courier || ' · tracking ' || v_tracking, v_user);

  elsif p_action = 'deliver' then
    if o.status <> 'dispatched' then
      raise exception 'Only a dispatched order can be marked delivered.' using errcode = 'OR010';
    end if;
    update public.orders set status = 'delivered', delivered_at = now(), delivered_by = 'artist' where id = o.id;
    insert into public.order_events (order_id, status, note, by_user)
    values (o.id, 'delivered', coalesce(v_note, case when o.payment_method = 'cod'
      then 'Delivered and cash collected' else 'Delivered' end), v_user);

  elsif p_action = 'refused' then
    if o.status <> 'dispatched' or o.payment_method <> 'cod' then
      raise exception 'Only a dispatched Cash on Delivery parcel can be reported as refused.' using errcode = 'OR010';
    end if;
    perform private.restore_order_stock(o.id);     -- the piece comes back to the artist
    update public.orders set status = 'refused', cancelled_at = now(),
           cancel_reason = coalesce('Parcel refused: ' || v_note, 'Parcel refused at the door')
     where id = o.id;
    insert into public.order_events (order_id, status, note, by_user)
    values (o.id, 'refused', coalesce(v_note, 'The buyer refused the parcel'), v_user);

  else
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  return p_action;
end;
$$;

revoke execute on function public.tidy_orders(), public.buyer_cancel_order(uuid, text),
  public.buyer_confirm_received(uuid), public.artist_order_action(uuid, text, text, text, text) from public, anon;
grant execute on function public.tidy_orders(), public.buyer_cancel_order(uuid, text),
  public.buyer_confirm_received(uuid), public.artist_order_action(uuid, text, text, text, text) to authenticated;
