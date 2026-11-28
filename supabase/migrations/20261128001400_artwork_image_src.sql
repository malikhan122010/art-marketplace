-- =============================================================================
-- Stage 8c · Photo addresses come only from our own storage
-- An uploaded artwork photo's address is never taken from the browser: the
-- database always rewrites it from the checked storage path, so a listing
-- can't point at an outside website. (The website turns "storage:<path>"
-- into the public storage address when showing it.)
-- =============================================================================

create function private.artwork_image_src() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.storage_path is not null then
    new.src := 'storage:' || new.storage_path;
  end if;
  return new;
end;
$$;

create trigger artwork_images_src before insert or update on public.artwork_images
  for each row execute function private.artwork_image_src();

revoke execute on function private.artwork_image_src() from public, anon, authenticated;
