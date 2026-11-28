-- =============================================================================
-- Stage 8c · Artists upload artworks; admins review each listing
-- (BLUEPRINT D35, D37, D38)
--
--   save_my_artwork(artwork, submit)  – create or edit a listing (approved
--       shops only). New or "big" changes go to review; small changes to a
--       live piece (price, stock, shipping, dispatch, COD, custom, framing)
--       go live instantly (D37).
--   remove_my_artwork(id)             – drafts are deleted, others hidden.
--   admin_decide_artwork(...)         – approve / send back with reasons /
--       reject (never allowed), logged (D38).
-- Photos live in the public "artworks" storage area, inside each artist's
-- own folder; only the artist can add or remove them.
-- =============================================================================

alter type public.artwork_status add value if not exists 'changes_requested' after 'pending_review';

alter table public.artworks
  add column review_reasons text[] not null default '{}'
    check (review_reasons <@ array['photos_unclear', 'print_as_original', 'wrong_category', 'details_missing',
                                   'price_issue', 'not_allowed', 'other']::text[]),
  add column review_note text check (char_length(review_note) <= 1000),
  add column submitted_at timestamptz,
  add column decided_at timestamptz;

alter table public.artwork_images add column storage_path text;

-- the artist can see their own listings' photos (drafts and in review too)
drop policy "images: read" on public.artwork_images;
create policy "images: read" on public.artwork_images
  for select to anon, authenticated
  using (
    exists (select 1 from public.artworks a where a.id = artwork_id and private.artwork_is_public(a))
    or exists (
      select 1 from public.artworks a join public.artist_profiles p on p.id = a.artist_id
      where a.id = artwork_id and p.user_id = (select auth.uid())
    )
    or (select private.is_admin())
  );

-- public storage area for artwork photos (shown on the site)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artworks', 'artworks', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "artworks: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "artworks: owner reads own" on storage.objects
  for select to authenticated
  using (bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "artworks: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'artworks' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- "My Painting!" → "my-painting-3f9a"
create function private.artwork_slug(title text) returns text
language sql volatile set search_path = '' as $$
  select left(coalesce(nullif(trim(both '-' from regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g')), ''), 'artwork'), 50)
         || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 5);
$$;

create function public.save_my_artwork(artwork jsonb, submit boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  shop public.artist_profiles;
  cur public.artworks;
  is_new boolean := (artwork ->> 'id') is null;
  imgs jsonb := coalesce(artwork -> 'images', '[]'::jsonb);
  img jsonb;
  prefix text;
  kind_v public.artwork_kind := (artwork ->> 'kind')::public.artwork_kind;
  cat text := artwork ->> 'category_slug';
  craft_v text := nullif(artwork ->> 'craft', '');
  price int := (artwork ->> 'price_pkr')::int;
  qty int := (artwork ->> 'quantity')::int;
  fee int := (artwork ->> 'shipping_fee_pkr')::int;
  yr int := nullif(artwork ->> 'year', '')::int;
  big_change boolean;
  new_status public.artwork_status;
  art_id uuid;
  i int := 0;
begin
  if me is null then
    raise exception 'Please log in first.' using errcode = '28000';
  end if;
  select * into shop from public.artist_profiles where user_id = me;
  if shop.id is null or shop.verification_status <> 'approved' then
    raise exception 'You can add artworks once your shop is approved.' using errcode = '42501';
  end if;
  prefix := me::text || '/';

  -- checks (the website checks these too; this is the last line of defence)
  if char_length(coalesce(artwork ->> 'title', '')) not between 2 and 80 then
    raise exception 'Please give the piece a title (2–80 characters).' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categories where slug = cat) then
    raise exception 'Please choose a world.' using errcode = '22023';
  end if;
  if cat <> 'crafts' then craft_v := null; end if;
  if cat = 'crafts' and craft_v is null then
    raise exception 'Please choose the craft type.' using errcode = '22023';
  end if;
  if price is null or price < 500 or price > 5000000 then
    raise exception 'Price must be between Rs 500 and Rs 5,000,000.' using errcode = '22023';
  end if;
  if kind_v = 'original' then qty := 1; end if;
  if qty is null or qty < 0 or qty > 100 then
    raise exception 'Stock must be between 0 and 100.' using errcode = '22023';
  end if;
  if fee is null or fee < 0 or fee > 20000 then
    raise exception 'Shipping fee must be between Rs 0 and Rs 20,000.' using errcode = '22023';
  end if;
  if yr is not null and (yr < 1900 or yr > extract(year from now())::int) then
    raise exception 'Please check the year.' using errcode = '22023';
  end if;
  if char_length(coalesce(artwork ->> 'medium', '')) not between 2 and 80
     or char_length(coalesce(artwork ->> 'dimensions', '')) not between 2 and 60 then
    raise exception 'Please add the medium and size.' using errcode = '22023';
  end if;
  if char_length(coalesce(artwork ->> 'description', '')) > 2000 or char_length(coalesce(artwork ->> 'process', '')) > 1500 then
    raise exception 'Description is too long.' using errcode = '22023';
  end if;
  if submit and char_length(coalesce(artwork ->> 'description', '')) < 30 then
    raise exception 'Please describe the piece in a few sentences (30+ characters).' using errcode = '22023';
  end if;
  if jsonb_array_length(imgs) < (case when submit then 1 else 0 end) or jsonb_array_length(imgs) > 6 then
    raise exception 'Please add 1 to 6 photos.' using errcode = '22023';
  end if;
  for img in select * from jsonb_array_elements(imgs) loop
    if left(img ->> 'path', char_length(prefix)) <> prefix or (img ->> 'path') like '%..%'
       or (img ->> 'width')::int not between 50 and 6000 or (img ->> 'height')::int not between 50 and 6000 then
      raise exception 'Photos must be your own uploads.' using errcode = '42501';
    end if;
  end loop;

  if not is_new then
    select * into cur from public.artworks where id = (artwork ->> 'id')::uuid and artist_id = shop.id for update;
    if cur.id is null then
      raise exception 'Artwork not found.' using errcode = 'P0002';
    end if;
    if cur.status in ('rejected', 'archived', 'sold') then
      raise exception 'This listing can no longer be edited.' using errcode = '42501';
    end if;
    big_change :=
      cur.title is distinct from artwork ->> 'title'
      or cur.category_slug is distinct from cat
      or cur.craft is distinct from craft_v
      or cur.kind is distinct from kind_v
      or cur.medium is distinct from artwork ->> 'medium'
      or cur.dimensions is distinct from artwork ->> 'dimensions'
      or cur.description is distinct from coalesce(artwork ->> 'description', '')
      or cur.process is distinct from coalesce(artwork ->> 'process', '')
      or cur.year is distinct from yr
      or cur.materials is distinct from array(select jsonb_array_elements_text(coalesce(artwork -> 'materials', '[]'::jsonb)))
      or (select coalesce(array_agg(storage_path order by sort_order), '{}') from public.artwork_images where artwork_id = cur.id)
         is distinct from array(select x ->> 'path' from jsonb_array_elements(imgs) x);
  end if;

  -- status (D37)
  if is_new then
    new_status := case when submit then 'pending_review' else 'draft' end;
  elsif cur.status = 'published' then
    new_status := case when big_change then 'pending_review' else 'published' end;
  elsif cur.status = 'pending_review' then
    new_status := 'pending_review';
  else -- draft or changes_requested
    new_status := case when submit then 'pending_review' else cur.status end;
  end if;

  if is_new then
    insert into public.artworks (artist_id, slug, status) values (shop.id, private.artwork_slug(artwork ->> 'title'), new_status)
    returning id into art_id;
  else
    art_id := cur.id;
  end if;

  update public.artworks set
    title = trim(artwork ->> 'title'),
    category_slug = cat,
    craft = craft_v,
    kind = kind_v,
    is_original = kind_v <> 'print',
    medium = trim(artwork ->> 'medium'),
    dimensions = trim(artwork ->> 'dimensions'),
    materials = (array(select jsonb_array_elements_text(coalesce(artwork -> 'materials', '[]'::jsonb))))[1:10],
    year = yr,
    description = coalesce(artwork ->> 'description', ''),
    process = coalesce(artwork ->> 'process', ''),
    price_pkr = price,
    quantity = qty,
    shipping_fee_pkr = fee,
    dispatch_days = coalesce(nullif(artwork ->> 'dispatch_days', ''), '3–5 working days'),
    framing = nullif(trim(coalesce(artwork ->> 'framing', '')), ''),
    cod_available = coalesce((artwork ->> 'cod_available')::boolean, true),
    custom_orders = coalesce((artwork ->> 'custom_orders')::boolean, false),
    mat = coalesce(nullif(artwork ->> 'mat', ''), 'ivory')::public.mat_tone,
    palette = (array(select jsonb_array_elements_text(coalesce(artwork -> 'palette', '[]'::jsonb))))[1:6],
    status = new_status,
    submitted_at = case when new_status = 'pending_review' and (is_new or cur.status <> 'pending_review') then now() else submitted_at end
  where id = art_id;

  -- photos: replace the set (first one is the main photo)
  delete from public.artwork_images where artwork_id = art_id;
  for img in select * from jsonb_array_elements(imgs) loop
    insert into public.artwork_images (artwork_id, src, storage_path, width, height, alt, kind, sort_order)
    values (art_id, img ->> 'src', img ->> 'path', (img ->> 'width')::int, (img ->> 'height')::int,
            left(coalesce(img ->> 'alt', ''), 300), case when i = 0 then 'main' else 'detail' end::public.image_kind, i);
    i := i + 1;
  end loop;

  return art_id;
end;
$$;

create function public.remove_my_artwork(p_artwork uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.artworks;
begin
  select w.* into a from public.artworks w join public.artist_profiles p on p.id = w.artist_id
  where w.id = p_artwork and p.user_id = (select auth.uid());
  if a.id is null then
    raise exception 'Artwork not found.' using errcode = 'P0002';
  end if;
  if a.status in ('draft', 'changes_requested') and a.decided_at is null and a.listed_at is null then
    delete from public.artworks where id = a.id;
    return 'deleted';
  end if;
  update public.artworks set status = 'archived' where id = a.id;
  return 'archived';
end;
$$;

create function public.admin_decide_artwork(p_artwork uuid, p_decision text, p_note text default null, p_reasons text[] default '{}')
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.artworks;
  note text := nullif(trim(coalesce(p_note, '')), '');
  reasons text[] := coalesce(p_reasons, '{}');
begin
  if not private.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_decision not in ('approve', 'changes', 'reject') then
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;
  select * into a from public.artworks where id = p_artwork for update;
  if a.id is null then
    raise exception 'Listing not found.' using errcode = 'P0002';
  end if;
  if a.status <> 'pending_review' then
    raise exception 'This listing has already been decided.' using errcode = 'AP010';
  end if;
  if p_decision = 'changes' and cardinality(reasons) = 0 and char_length(coalesce(note, '')) < 5 then
    raise exception 'Please tick at least one reason (or write a note).' using errcode = 'AP012';
  end if;
  if p_decision = 'changes' and 'other' = any (reasons) and char_length(coalesce(note, '')) < 5 then
    raise exception 'You ticked "Something else": please explain it in the note.' using errcode = 'AP013';
  end if;

  update public.artworks set
    status = case p_decision when 'approve' then 'published'::public.artwork_status
                             when 'changes' then 'changes_requested'::public.artwork_status
                             else 'rejected'::public.artwork_status end,
    review_reasons = case when p_decision = 'approve' then '{}' else reasons end,
    review_note = note,
    decided_at = now(),
    listed_at = case when p_decision = 'approve' then coalesce(listed_at, current_date) else listed_at end
  where id = a.id;

  perform private.log_admin('artwork_' || p_decision, 'artwork', a.id::text,
    nullif(concat_ws(' · ', nullif(array_to_string(reasons, ', '), ''), note), ''));
end;
$$;

revoke execute on function public.save_my_artwork(jsonb, boolean), public.remove_my_artwork(uuid),
  public.admin_decide_artwork(uuid, text, text, text[]) from public, anon;
grant execute on function public.save_my_artwork(jsonb, boolean), public.remove_my_artwork(uuid),
  public.admin_decide_artwork(uuid, text, text, text[]) to authenticated;
revoke execute on function private.artwork_slug(text) from public, anon, authenticated;
