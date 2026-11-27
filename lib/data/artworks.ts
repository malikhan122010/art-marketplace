import type { Artwork, ArtistProfile, ArtistStory, ArtworkDetail, Category, Review } from "@/lib/types";
import { sampleArtworks } from "./sample-artworks";
import { sampleArtistStories, sampleCategories } from "./sample-content";
import { sampleArtists, sampleArtworkDetails, sampleReviews } from "./sample-details";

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

/** Everything the artwork page needs: the piece, its details, artist, reviews and related work. */
export async function getArtworkPage(slug: string): Promise<
  | {
      artwork: Artwork;
      detail: ArtworkDetail;
      artist: ArtistProfile;
      reviews: Review[];
      related: Artwork[];
      categoryName: string;
    }
  | undefined
> {
  const artwork = sampleArtworks.find((a) => a.slug === slug);
  if (!artwork) return undefined;
  const artist = sampleArtists.find((p) => p.slug === artwork.artist.slug)!;
  // Related: same artist first, then same category, then anything else; never the piece itself
  const others = sampleArtworks.filter((a) => a.id !== artwork.id);
  const related = [
    ...others.filter((a) => a.artist.slug === artwork.artist.slug),
    ...others.filter((a) => a.artist.slug !== artwork.artist.slug && a.category === artwork.category),
    ...others.filter((a) => a.artist.slug !== artwork.artist.slug && a.category !== artwork.category),
  ].slice(0, 3);
  return {
    artwork,
    detail: sampleArtworkDetails[artwork.id],
    artist,
    reviews: sampleReviews.filter((r) => r.artworkId === artwork.id),
    related,
    categoryName: sampleCategories.find((c) => c.slug === artwork.category)!.name,
  };
}

export async function getArtists(): Promise<(ArtistProfile & { works: Artwork[] })[]> {
  return sampleArtists.map((p) => ({ ...p, works: sampleArtworks.filter((a) => a.artist.slug === p.slug) }));
}

export async function getArtistBySlug(slug: string) {
  const all = await getArtists();
  return all.find((a) => a.slug === slug);
}

/** The words a piece can be found by, everywhere search is offered (lower case). */
function searchTextFor(a: Artwork): string {
  const detail = sampleArtworkDetails[a.id];
  const artist = sampleArtists.find((p) => p.slug === a.artist.slug);
  const category = sampleCategories.find((c) => c.slug === a.category);
  return [
    a.title,
    a.artist.name,
    a.artist.city,
    artist?.discipline,
    a.medium,
    detail.kind,
    detail.materials.join(" "),
    category?.name,
    category?.blurb,
    a.craft,
    detail.description,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Artworks with the extra fields browsing, filters and search need. */
export async function getBrowseItems() {
  return sampleArtworks.map((a) => ({ ...a, kind: sampleArtworkDetails[a.id].kind, searchText: searchTextFor(a) }));
}
export type BrowseItem = Awaited<ReturnType<typeof getBrowseItems>>[number];

/** The choices offered in the filter bar: categories, artists and cities that have work on the wall. */
export async function getBrowseOptions() {
  const artistMap = new Map(sampleArtworks.map((a) => [a.artist.slug, a.artist.name]));
  return {
    categories: sampleCategories.map((c) => ({ slug: c.slug, name: c.name })),
    artists: [...artistMap].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name)),
    cities: [...new Set(sampleArtworks.map((a) => a.artist.city))].sort(),
  };
}

/** A small list the header search panel uses for instant suggestions. */
export async function getSearchIndex() {
  return {
    artworks: sampleArtworks.map((a) => ({
      slug: a.slug,
      title: a.title,
      artist: a.artist.name,
      city: a.artist.city,
      medium: a.medium,
      image: a.image.src,
      searchText: searchTextFor(a),
    })),
    artists: sampleArtists.map((p) => ({ slug: p.slug, name: p.name, discipline: p.discipline, city: p.city })),
    categories: sampleCategories.map((c) => {
      const cover = byId(c.coverArtworkId);
      return {
        slug: c.slug,
        name: c.name,
        blurb: c.blurb,
        cover: cover ? { src: cover.image.src, width: cover.image.width, height: cover.image.height } : undefined,
      };
    }),
  };
}
export type SearchIndex = Awaited<ReturnType<typeof getSearchIndex>>;
