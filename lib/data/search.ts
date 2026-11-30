import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { getArtists, getArtworks, getCategories } from "./artworks";
import { offlineMode, sampleSearch } from "./offline";

/*
  REAL SEARCH (Stage 7b). The database does the matching and ranking
  (supabase/migrations/…_search.sql): word roots, partial words while typing,
  and a forgiving match for typos. Results for each search are cached and
  refresh with the "catalog" tag, like the rest of the gallery.
*/

export const MAX_QUERY = 100;

export function cleanQuery(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY);
}

export interface SearchResults {
  q: string;
  /** artwork slugs, best match first */
  artworks: string[];
  /** artist slugs, best match first */
  artists: string[];
  /** category slugs whose name matches */
  categories: string[];
}

export async function searchCatalog(rawQuery: string): Promise<SearchResults> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const q = cleanQuery(rawQuery);
  if (!q) return { q, artworks: [], artists: [], categories: [] };

  let artworkSlugs: string[];
  let artistSlugs: string[];
  const categories = await getCategories();
  if (offlineMode()) {
    const found = sampleSearch(q);
    artworkSlugs = found.artworks;
    artistSlugs = found.artists;
  } else {
    const db = createPublicClient();
    const [works, people] = await Promise.all([
      db.rpc("search_artworks", { q, max_results: 100 }),
      db.rpc("search_artists", { q }),
    ]);
    if (works.error) throw new Error(`Search failed: ${works.error.message}`);
    if (people.error) throw new Error(`Search failed: ${people.error.message}`);
    artworkSlugs = (works.data as { slug: string }[]).map((r) => r.slug);
    artistSlugs = (people.data as { slug: string }[]).map((r) => r.slug);
  }

  // Studios: every word typed appears at the start of a word in the name ("truck", "craf…")
  const words = q.toLowerCase().split(" ");
  const cats = categories
    .filter((c) => {
      const nameWords = c.name.toLowerCase().split(/[^a-z0-9]+/);
      return words.every((w) => nameWords.some((n) => n.startsWith(w)));
    })
    .map((c) => c.slug);

  return {
    q,
    artworks: artworkSlugs,
    artists: artistSlugs,
    categories: cats,
  };
}

/** Search results with what the header panel shows for each match. */
export async function searchSuggestions(rawQuery: string) {
  const [results, artworks, artists, categories] = await Promise.all([
    searchCatalog(rawQuery),
    getArtworks(),
    getArtists(),
    getCategories(),
  ]);
  const bySlug = new Map(artworks.map((a) => [a.slug, a]));
  return {
    q: results.q,
    artworkSlugs: results.artworks,
    artworks: results.artworks
      .slice(0, 5)
      .map((s) => bySlug.get(s))
      .filter((a) => !!a)
      .map((a) => ({
        slug: a.slug,
        title: a.title,
        artist: a.artist.name,
        city: a.artist.city,
        image: a.image.src,
      })),
    artists: results.artists
      .slice(0, 3)
      .map((s) => artists.find((p) => p.slug === s))
      .filter((p) => !!p)
      .map((p) => ({
        slug: p.slug,
        name: p.name,
        discipline: p.discipline,
        city: p.city,
      })),
    categories: results.categories
      .slice(0, 3)
      .map((s) => categories.find((c) => c.slug === s))
      .filter((c) => !!c)
      .map((c) => ({ slug: c.slug, name: c.name })),
  };
}
export type SearchSuggestions = Awaited<ReturnType<typeof searchSuggestions>>;
