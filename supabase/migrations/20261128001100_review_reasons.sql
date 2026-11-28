-- =============================================================================
-- Stage 8d · Owner's changes to the review (BLUEPRINT D6 updated, D36)
-- 1. "Phone confirmed" is optional: Approve no longer requires it.
-- 2. Sending an application back uses ticked reasons (plus an optional note)
--    that the artist sees, fixes and re-applies. "Reject" stays as a
--    permanent decision for clear fakes or fraud.
-- =============================================================================

alter table public.artist_applications
  add column review_reasons text[] not null default '{}'
  check (review_reasons <@ array['printed_work', 'portfolio_unclear', 'cnic_unclear', 'cnic_mismatch',
                                 'selfie_unclear', 'phone_unreachable', 'details_incomplete', 'other']::text[]);

drop function public.admin_decide_artist(uuid, text, text);

create function public.admin_decide_artist(
  p_artist uuid,
  p_decision text,
  p_note text default null,
  p_reasons text[] default '{}'
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  shop public.artist_profiles;
  note text := nullif(trim(coalesce(p_note, '')), '');
  reasons text[] := coalesce(p_reasons, '{}');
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
  if p_decision = 'changes' and cardinality(reasons) = 0 and char_length(coalesce(note, '')) < 5 then
    raise exception 'Please tick at least one reason (or write a note).' using errcode = 'AP012';
  end if;
  if p_decision = 'changes' and 'other' = any (reasons) and char_length(coalesce(note, '')) < 5 then
    raise exception 'You ticked "Something else": please explain it in the note.' using errcode = 'AP013';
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
  set review_note = note,
      review_reasons = case when p_decision = 'approve' then '{}' else reasons end,
      decided_at = now(),
      decided_by = (select auth.uid())
  where artist_id = p_artist;

  -- approve or (permanent) reject: CNIC + selfie files are deleted in 30 days (D7)
  if p_decision in ('approve', 'reject') then
    update public.artist_verifications set delete_after = current_date + 30 where artist_id = p_artist;
  end if;

  if p_decision = 'approve' then
    update public.profiles set role = 'artist' where id = shop.user_id and role = 'customer';
  end if;

  perform private.log_admin('artist_' || p_decision, 'artist', p_artist::text,
    nullif(concat_ws(' · ', nullif(array_to_string(reasons, ', '), ''), note), ''));
end;
$$;

revoke execute on function public.admin_decide_artist(uuid, text, text, text[]) from public, anon;
grant execute on function public.admin_decide_artist(uuid, text, text, text[]) to authenticated;
