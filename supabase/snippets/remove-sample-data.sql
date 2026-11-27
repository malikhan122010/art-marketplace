-- Removes every sample row before launch (BLUEPRINT D30).
-- Run once in the Supabase SQL editor (or with `supabase db query`), after real
-- artists and artworks exist. Categories and settings are kept.
begin;
  update public.categories set cover_artwork_id = null
    where cover_artwork_id in (select id from public.artworks where is_sample);
  delete from public.reviews where is_sample;
  delete from public.artworks where is_sample;          -- images go with them
  delete from public.artist_profiles where is_sample;
commit;
