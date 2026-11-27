import type { Artwork, ArtistStory, Category } from "@/lib/types";
import { sampleArtworks } from "./sample-artworks";
import { sampleArtistStories, sampleCategories } from "./sample-content";

/*
  The ONE place pages get data from.
  Today: sample data. Stage 7: these functions will query Supabase instead,
  and no page needs to change.
*/

const byId = (id: string) => sampleArtworks.find((a) => a.id === id);

export async function getArtworks(): Promise<Artwork[]> {
  return sampleArtworks;
}

export async function getArtworkBySlug(slug: string): Promise<Artwork | undefined> {
  return sampleArtworks.find((a) => a.slug === slug);
}

/** Hand-picked by the curators (later: an admin "featured" flag). */
export async function getFeaturedArtworks(): Promise<Artwork[]> {
  return ["a1", "a4", "a10"].map(byId).filter((a): a is Artwork => !!a);
}

/** Most viewed/wishlisted this week (later: real analytics). */
export async function getTrendingArtworks(): Promise<Artwork[]> {
  return ["a3", "a6", "a9"].map(byId).filter((a): a is Artwork => !!a);
}

/** Newest listings first. */
export async function getRecentArtworks(limit = 3): Promise<Artwork[]> {
  return [...sampleArtworks].sort((a, b) => b.listedAt.localeCompare(a.listedAt)).slice(0, limit);
}

export async function getCategories(): Promise<(Category & { cover: Artwork; count: number })[]> {
  return sampleCategories.map((c) => ({
    ...c,
    cover: byId(c.coverArtworkId)!,
    count: sampleArtworks.filter((a) => a.category === c.slug).length,
  }));
}

/** One category with everything its studio page needs. */
export async function getCategoryBySlug(slug: string) {
  const all = await getCategories();
  const index = all.findIndex((c) => c.slug === slug);
  if (index < 0) return undefined;
  return {
    category: all[index],
    artworks: sampleArtworks.filter((a) => a.category === slug),
    /** the next studio along, for "Continue to the next studio" */
    next: all[(index + 1) % all.length],
  };
}

export async function getArtistStories(): Promise<(ArtistStory & { artwork: Artwork })[]> {
  return sampleArtistStories.map((s) => ({ ...s, artwork: byId(s.featuredArtworkId)! }));
}
