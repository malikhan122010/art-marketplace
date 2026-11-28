-- =============================================================================
-- Stage 8d · Admin review of artist applications (BLUEPRINT D6, D7)
--
-- Only admins can run these (each checks private.is_admin() itself), and
-- every decision is written to admin_actions.
--   admin_set_phone_confirmed  – tick after calling the applicant (D6)
--   admin_decide_artist        – approve / ask for changes / reject
--   admin_mark_files_deleted   – record that CNIC + selfie files were removed
-- Approval needs the phone to be confirmed first. Approve or reject starts
-- the 30-day clock for deleting the CNIC and selfie files (D7).
-- =============================================================================

create function private.log_admin(p_action text, p_target_type text, p_target_id text, p_note text)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_actions (admin_id, action, target_type, target_id, note)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, p_note);
$$;
revoke execute on function private.log_admin(text, text, text, text) from public, anon, authenticated;

create function public.admin_set_phone_confirmed(p_artist uuid, p_confirmed boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  update public.artist_applications set phone_confirmed = p_confirmed where artist_id = p_artist;
  if not found then
    raise exception 'Application not found.' using errcode = 'P0002';
  end if;
  perform private.log_admin(case when p_confirmed then 'phone_confirmed' else 'phone_unconfirmed' end,
                            'artist', p_artist::text, null);
end;
$$;

create function public.admin_decide_artist(p_artist uuid, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  shop public.artist_profiles;
  app public.artist_applications;
  note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_decision not in ('approve', 'changes', 'reject') then
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;
  select * into shop from public.artist_profiles where id = p_artist for update;
  if shop.id is null then
    raise exception 'Application not found.' using errcode = 'P0002';
  end if;
  if shop.verification_status <> 'pending' then
    raise exception 'This application has already been decided.' using errcode = 'AP010';
  end if;
  select * into app from public.artist_applications where artist_id = p_artist;
  if p_decision = 'approve' and not coalesce(app.phone_confirmed, false) then
    raise exception 'Please call the artist and confirm their phone first.' using errcode = 'AP011';
  end if;
  if p_decision = 'changes' and char_length(coalesce(note, '')) < 5 then
    raise exception 'Please tell the artist what to change.' using errcode = 'AP012';
  end if;
  if char_length(coalesce(note, '')) > 1000 then
    raise exception 'Please keep the note under 1,000 characters.' using errcode = '22023';
  end if;

  update public.artist_profiles
  set verification_status = case p_decision
        when 'approve' then 'approved'::public.verification_status
        when 'changes' then 'changes_requested'::public.verification_status
        else 'rejected'::public.verification_status end
  where id = p_artist;

  update public.artist_applications
  set review_note = note, decided_at = now(), decided_by = (select auth.uid())
  where artist_id = p_artist;

  -- approve or reject: CNIC + selfie files are deleted 30 days from now (D7)
  if p_decision in ('approve', 'reject') then
    update public.artist_verifications set delete_after = current_date + 30 where artist_id = p_artist;
  end if;

  -- an approved applicant becomes an artist (an admin stays an admin)
  if p_decision = 'approve' then
    update public.profiles set role = 'artist' where id = shop.user_id and role = 'customer';
  end if;

  perform private.log_admin('artist_' || p_decision, 'artist', p_artist::text, note);
end;
$$;

create function public.admin_mark_files_deleted(p_artist uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  update public.artist_verifications set files_deleted_at = now()
  where artist_id = p_artist and delete_after is not null and delete_after <= current_date;
  perform private.log_admin('verification_files_deleted', 'artist', p_artist::text, null);
end;
$$;

-- Re-sending after "needs changes" resets the review (the earlier note stays
-- visible to the admin in the log).
revoke execute on function public.admin_set_phone_confirmed(uuid, boolean), public.admin_decide_artist(uuid, text, text),
  public.admin_mark_files_deleted(uuid) from public, anon;
grant execute on function public.admin_set_phone_confirmed(uuid, boolean), public.admin_decide_artist(uuid, text, text),
  public.admin_mark_files_deleted(uuid) to authenticated;
