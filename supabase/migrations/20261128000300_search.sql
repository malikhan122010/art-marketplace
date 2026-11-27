-- =============================================================================
-- Stage 7b · Real full-text search
--
-- Plain-language guide:
--   * Every artwork gets a "search_vector": its important words, reduced to
--     their root ("landscapes" → "landscap", "painted" → "paint") and weighted
--     by importance (title and artist A, category/craft/medium B, city and
--     discipline C, description D). The database keeps it up to date itself.
--   * search_artworks('...') returns matching artworks, best first. Partial
--     words work while typing ("pott" → pottery), and if nothing matches it
--     tries a forgiving "looks similar" match for typos ("potery").
--   * The functions run with the visitor's permissions, so search can only
--     ever return what that visitor is allowed to see (RLS still applies).
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- Plain words for each craft type, so "ceramics" or "textile" find the right pieces.
create function public.craft_words(craft text) returns text
language sql immutable set search_path = '' as $$
  select case craft
    when 'woodwork' then 'woodwork wood carving carved'
    when 'pottery' then 'pottery ceramics ceramic'
    when 'embroidery' then 'embroidery textiles textile needlework'
    when 'resin' then 'resin'
    when 'paper' then 'paper cardboard papercraft'
    else ''
  end;
$$;

-- The weighted words for one artwork (looks up its artist and category).
create function public.artwork_search_document(a public.artworks) returns tsvector
language sql stable security definer set search_path = '' as $$
  select
    setweight(to_tsvector('english', coalesce(a.title, '') || ' ' || coalesce(p.name, '')), 'A') ||
    setweight(to_tsvector('english',
      coalesce(c.name, '') || ' ' || public.craft_words(a.craft) || ' ' ||
      coalesce(a.medium, '') || ' ' || array_to_string(a.materials, ' ')), 'B') ||
    setweight(to_tsvector('english',
      coalesce(p.city, '') || ' ' || coalesce(p.discipline, '') || ' ' || a.kind::text), 'C') ||
    setweight(to_tsvector('english', coalesce(a.description, '') || ' ' || coalesce(a.process, '')), 'D')
  from (select 1) one
  left join public.artist_profiles p on p.id = a.artist_id
  left join public.categories c on c.slug = a.category_slug;
$$;

alter table public.artworks add column search_vector tsvector;
create index artworks_search_idx on public.artworks using gin (search_vector);
create index artworks_title_trgm_idx on public.artworks using gin (lower(title) extensions.gin_trgm_ops);

-- keep it current when an artwork changes…
create function public.artworks_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.search_vector := public.artwork_search_document(new);
  return new;
end;
$$;
create trigger artworks_search before insert or update on public.artworks
  for each row execute function public.artworks_refresh_search();

-- …and when the artist's name, city or discipline changes, or a category is renamed.
create function public.artist_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.artworks set search_vector = public.artwork_search_document(artworks)
  where artist_id = new.id;
  return null;
end;
$$;
create trigger artist_profiles_search after update of name, city, discipline on public.artist_profiles
  for each row execute function public.artist_refresh_search();

create function public.category_refresh_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.artworks set search_vector = public.artwork_search_document(artworks)
  where category_slug = new.slug;
  return null;
end;
$$;
create trigger categories_search after update of name on public.categories
  for each row execute function public.category_refresh_search();

-- fill it in for the pieces already in the database
update public.artworks set search_vector = public.artwork_search_document(artworks);

-- Turns what someone typed into a database search: each word must match,
-- and the last letters typed can be the start of a longer word.
create function public.to_prefix_tsquery(q text) returns tsquery
language sql immutable set search_path = '' as $$
  select case
    when count(*) = 0 then null
    else to_tsquery('english', string_agg(w || ':*', ' & '))
  end
  from regexp_split_to_table(
    lower(regexp_replace(left(coalesce(q, ''), 100), '[^[:alnum:][:space:]]', ' ', 'g')),
    '[[:space:]]+'
  ) as w
  where w <> '';
$$;

-- Matching artworks, best first (max 100).
create function public.search_artworks(q text, max_results integer default 60)
returns table (slug text, rank real)
language sql stable set search_path = '' as $$
  with query as (
    select public.to_prefix_tsquery(q) as tsq, lower(left(trim(coalesce(q, '')), 100)) as raw
  ),
  fts as (
    select a.slug, ts_rank_cd(a.search_vector, query.tsq)::real as rank
    from public.artworks a, query
    where query.tsq is not null and a.search_vector @@ query.tsq
  ),
  fuzzy as (
    select a.slug, (extensions.word_similarity(query.raw, lower(a.title || ' ' || p.name)) / 10)::real as rank
    from public.artworks a
    join public.artist_profiles p on p.id = a.artist_id, query
    where not exists (select 1 from fts)
      and length(query.raw) >= 3
      and extensions.word_similarity(query.raw, lower(a.title || ' ' || p.name)) >= 0.45
  )
  select r.slug, r.rank from (select * from fts union all select * from fuzzy) r
  order by r.rank desc, r.slug
  limit least(greatest(coalesce(max_results, 60), 1), 100);
$$;

-- Matching artists, best first (max 20).
create function public.search_artists(q text)
returns table (slug text, rank real)
language sql stable set search_path = '' as $$
  with query as (
    select public.to_prefix_tsquery(q) as tsq, lower(left(trim(coalesce(q, '')), 100)) as raw
  ),
  fts as (
    select p.slug, ts_rank_cd(
      setweight(to_tsvector('english', p.name), 'A') ||
      setweight(to_tsvector('english', p.discipline || ' ' || p.city), 'B') ||
      setweight(to_tsvector('english', p.bio), 'D'),
      query.tsq)::real as rank
    from public.artist_profiles p, query
    where query.tsq is not null
      and (setweight(to_tsvector('english', p.name), 'A') ||
           setweight(to_tsvector('english', p.discipline || ' ' || p.city), 'B') ||
           setweight(to_tsvector('english', p.bio), 'D')) @@ query.tsq
  ),
  fuzzy as (
    select p.slug, (extensions.word_similarity(query.raw, lower(p.name)) / 10)::real as rank
    from public.artist_profiles p, query
    where not exists (select 1 from fts)
      and length(query.raw) >= 3
      and extensions.word_similarity(query.raw, lower(p.name)) >= 0.45
  )
  select r.slug, r.rank from (select * from fts union all select * from fuzzy) r
  order by r.rank desc, r.slug
  limit 20;
$$;

grant execute on function public.search_artworks(text, integer), public.search_artists(text) to anon, authenticated;
-- internal helpers: only the database itself may run these
revoke execute on function public.artwork_search_document(public.artworks), public.artworks_refresh_search(),
  public.artist_refresh_search(), public.category_refresh_search() from public, anon, authenticated;
