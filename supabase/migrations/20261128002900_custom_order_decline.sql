-- =============================================================================
-- Stage 11c · A custom piece's order can't be declined from the orders page;
-- the artist cancels the custom request instead (so the deposit is refunded).
-- =============================================================================

create or replace function public.artist_order_action(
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
    if o.custom_request_id is not null then
      raise exception 'This is a custom piece: cancel it from the custom request instead, so the deposit is handled correctly.' using errcode = 'OR010';
    end if;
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
