import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { publicStorageUrl } from "@/lib/storage-url";
import { offlineMode, sampleCatalog } from "./offline";
import type {
  Artwork,
  ArtworkDetail,
  ArtworkImage,
  ArtworkKind,
  ArtistProfile,
  ArtistStory,
  Category,
  CategorySlug,
  CraftType,
  MatTone,
  Review,
} from "@/lib/types";

/*
  The ONE place pages get gallery data from (Stage 7a: Supabase).
  Function names and shapes are unchanged from the sample-data version, so no
  page had to change.

  How it stays fast: loadCatalog() reads the public catalogue once and is
  cached ("use cache", tagged "catalog"), so gallery pages are built ahead of
  time. When an admin publishes or edits something (Stage 9), we refresh the
  "catalog" tag and the pages rebuild with the new data.
  The database rules (RLS) mean this only ever sees published work by
  approved artists.

  Later, when the gallery holds thousands of pieces, the heavy lists (Explore,
  search) move to paged database queries (Stage 7b onwards).
*/

type Detailed = Artwork & {
  detail: ArtworkDetail;
  createdAt: string;
  /** extra photos after the main one (Stage 8c uploads) */
  extraImages: ArtworkImage[];
};

interface Catalog {
  artworks: Detailed[];
  categories: Category[];
  artists: ArtistProfile[];
  stories: ArtistStory[];
  reviews: Review[];
}

const CATEGORY_FIELDS =
  "slug, name, blurb, studio, headline, intro, notes, story, highlights, sort_order, cover_artwork_id";
const ARTIST_FIELDS =
  "id, slug, name, city, discipline, bio, years_practising, custom_orders, commission_time, joined, story_quote, story, story_rank, featured_artwork_id, avatar_path, created_at";
const ARTWORK_FIELDS =
  "id, slug, title, category_slug, craft, medium, dimensions, price_pkr, mat, palette, kind, is_original, cod_available, custom_orders, year, description, process, materials, quantity, shipping_fee_pkr, dispatch_days, framing, listed_at, featured_rank, trending_rank, promoted_until, created_at, artist:artist_profiles!artworks_artist_id_fkey!inner(slug, name, city, cod_blocked), images:artwork_images(src, width, height, alt, kind, sort_order, cutout_path, cutout_width, cutout_height)";

/** Uploaded photos are stored as "storage:<path>" (set by the database); turn that into the public address. */
export function imageSrc(src: string): string {
  return src.startsWith("storage:")
    ? publicStorageUrl("artworks", src.slice(8))
    : src;
}

function fail(what: string, error: { message: string } | null): never {
  throw new Error(
    `Could not load ${what} from the database: ${error?.message ?? "unknown error"}`,
  );
}

async function loadCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  if (offlineMode()) return sampleCatalog();

  const db = createPublicClient();
  const [cats, artistRows, works, reviewRows] = await Promise.all([
    db.from("categories").select(CATEGORY_FIELDS).order("sort_order"),
    db.from("artist_profiles").select(ARTIST_FIELDS).order("created_at"),
    db.from("artworks").select(ARTWORK_FIELDS).order("created_at"),
    db
      .from("reviews")
      .select("id, artwork_id, author_name, city, rating, text, reviewed_on, photo_path, artist_reply")
      .eq("status", "visible")
      .order("reviewed_on", { ascending: false }),
  ]);
  if (cats.error) fail("categories", cats.error);
  if (artistRows.error) fail("artists", artistRows.error);
  if (works.error) fail("artworks", works.error);
  if (reviewRows.error) fail("reviews", reviewRows.error);

  const artworks: Detailed[] = works.data.map((w) => {
    const artist = Array.isArray(w.artist) ? w.artist[0] : w.artist;
    const images = [...(w.images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    const main = images.find((i) => i.kind === "main") ?? images[0];
    return {
      id: w.id,
      slug: w.slug,
      title: w.title,
      artist: { name: artist.name, slug: artist.slug, city: artist.city },
      category: w.category_slug as CategorySlug,
      pricePKR: w.price_pkr,
      medium: w.medium,
      dimensions: w.dimensions,
      image: main
        ? {
            src: imageSrc(main.src),
            width: main.width,
            height: main.height,
            alt: main.alt,
            ...(main.cutout_path && main.cutout_width && main.cutout_height
              ? { cutout: { src: publicStorageUrl("artworks", main.cutout_path), width: main.cutout_width, height: main.cutout_height } }
              : {}),
          }
        : {
            src: "/samples/dawn-over-hunza.svg",
            width: 1200,
            height: 1500,
            alt: "",
          },
      mat: w.mat as MatTone,
      palette: w.palette ?? [],
      isOriginal: w.is_original,
      // no COD while the artist is 30+ days late with commission (D44)
      codAvailable: w.cod_available && !(artist as { cod_blocked?: boolean }).cod_blocked,
      customOrders: w.custom_orders,
      listedAt: w.listed_at ?? w.created_at.slice(0, 10),
      ...(w.craft ? { craft: w.craft as CraftType } : {}),
      extraImages: images
        .filter((i) => i !== main)
        .map((i) => ({
          src: imageSrc(i.src),
          width: i.width,
          height: i.height,
          alt: i.alt,
        })),
      featuredRank: w.featured_rank,
      trendingRank: w.trending_rank,
      // a running paid boost (D75); the catalogue refreshes at least hourly, so an
      // ended boost drops off within the hour (and at once after any admin change)
      promoted: !!w.promoted_until && Date.parse(w.promoted_until) > Date.now(),
      createdAt: w.created_at,
      detail: {
        kind: w.kind as ArtworkKind,
        year: w.year ?? new Date(w.created_at).getFullYear(),
        description: w.description,
        process: w.process,
        materials: w.materials ?? [],
        quantity: w.quantity,
        shippingFeePKR: w.shipping_fee_pkr,
        dispatchDays: w.dispatch_days,
        ...(w.framing ? { framing: w.framing } : {}),
      },
    } as Detailed & {
      featuredRank: number | null;
      trendingRank: number | null;
    };
  });
  const slugById = new Map(artworks.map((a) => [a.id, a.slug]));

  const categories: Category[] = cats.data.map((c) => ({
    slug: c.slug as CategorySlug,
    name: c.name,
    blurb: c.blurb,
    studio: c.studio as CategorySlug,
    coverArtworkId: c.cover_artwork_id ?? "",
    headline: c.headline,
    intro: c.intro,
    notes: (c.notes ?? []) as Category["notes"],
    story: c.story,
    highlights: c.highlights ?? [],
  }));

  const artists: ArtistProfile[] = artistRows.data.map((p) => ({
    slug: p.slug,
    name: p.name,
    city: p.city,
    discipline: p.discipline,
    bio: p.bio,
    yearsPractising: p.years_practising,
    customOrders: p.custom_orders,
    ...(p.commission_time ? { commissionTime: p.commission_time } : {}),
    joined: p.joined,
    ...(p.avatar_path
      ? { avatar: publicStorageUrl("avatars", p.avatar_path) }
      : {}),
  }));

  const stories: ArtistStory[] = artistRows.data
    .filter(
      (p) =>
        p.story_rank !== null &&
        p.story &&
        p.featured_artwork_id &&
        slugById.has(p.featured_artwork_id),
    )
    .sort((a, b) => (a.story_rank ?? 0) - (b.story_rank ?? 0))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      city: p.city,
      discipline: p.discipline,
      quote: p.story_quote ?? "",
      story: p.story ?? "",
      featuredArtworkId: p.featured_artwork_id!,
      yearsPractising: p.years_practising,
    }));

  const reviews: Review[] = reviewRows.data.map((r) => ({
    id: r.id,
    artworkId: r.artwork_id,
    name: r.author_name,
    city: r.city ?? "",
    rating: r.rating,
    text: r.text,
    date: r.reviewed_on,
    photo: r.photo_path ? publicStorageUrl("review-photos", r.photo_path) : null,
    reply: r.artist_reply ?? null,
  }));

  return { artworks, categories, artists, stories, reviews };
}

/** The public Artwork shape (without the extra detail fields). */
const INTERNAL_KEYS = new Set([
  "detail",
  "createdAt",
  "extraImages",
  "featuredRank",
  "trendingRank",
]);

function toArtwork(a: Detailed): Artwork {
  return Object.fromEntries(
    Object.entries(a).filter(([k]) => !INTERNAL_KEYS.has(k)),
  ) as unknown as Artwork;
}

function ranked(
  list: Detailed[],
  key: "featuredRank" | "trendingRank",
): Artwork[] {
  return list
    .map((a) => ({
      a,
      r: (a as unknown as Record<string, number | null>)[key],
    }))
    .filter((x): x is { a: Detailed; r: number } => typeof x.r === "number")
    .sort((x, y) => x.r - y.r)
    .map((x) => toArtwork(x.a));
}

export async function getArtworks(): Promise<Artwork[]> {
  return (await loadCatalog()).artworks.map(toArtwork);
}

export async function getArtworkBySlug(
  slug: string,
): Promise<Artwork | undefined> {
  const a = (await loadCatalog()).artworks.find((w) => w.slug === slug);
  return a && toArtwork(a);
}

/** What the bag shows for each piece (Stage 10a): live price, stock and shipping. */
export interface BagLine {
  slug: string;
  title: string;
  artist: { name: string; slug: string; city: string };
  image: Artwork["image"];
  mat: Artwork["mat"];
  pricePKR: number;
  shippingFeePKR: number;
  stock: number;
  kind: ArtworkDetail["kind"];
  codAvailable: boolean;
  dispatchDays: string;
}

/** Live details for the pieces in a bag; pieces no longer on sale are left out. */
export async function getBagLines(slugs: string[]): Promise<BagLine[]> {
  const { artworks } = await loadCatalog();
  return slugs.flatMap((slug) => {
    const a = artworks.find((w) => w.slug === slug);
    if (!a) return [];
    return [
      {
        slug: a.slug,
        title: a.title,
        artist: a.artist,
        image: a.image,
        mat: a.mat,
        pricePKR: a.pricePKR,
        shippingFeePKR: a.detail.shippingFeePKR,
        stock: a.detail.quantity,
        kind: a.detail.kind,
        codAvailable: a.codAvailable,
        dispatchDays: a.detail.dispatchDays,
      },
    ];
  });
}

/** Hand-picked by the curators (featured_rank, set by an admin). */
export async function getFeaturedArtworks(): Promise<Artwork[]> {
  return ranked((await loadCatalog()).artworks, "featuredRank");
}

/** The "Trending" row (trending_rank; later: real analytics). */
export async function getTrendingArtworks(): Promise<Artwork[]> {
  return ranked((await loadCatalog()).artworks, "trendingRank");
}

/** Newest listings first. */
export async function getRecentArtworks(limit = 3): Promise<Artwork[]> {
  const { artworks } = await loadCatalog();
  return [...artworks]
    .sort((a, b) => b.listedAt.localeCompare(a.listedAt))
    .slice(0, limit)
    .map(toArtwork);
}

export async function getCategories(): Promise<
  (Category & { cover: Artwork; count: number })[]
> {
  const { categories, artworks } = await loadCatalog();
  return categories.flatMap((c) => {
    const inCat = artworks.filter((a) => a.category === c.slug);
    const cover = artworks.find((a) => a.id === c.coverArtworkId) ?? inCat[0];
    // a world with nothing on the wall yet is hidden until work arrives
    return cover
      ? [{ ...c, cover: toArtwork(cover), count: inCat.length }]
      : [];
  });
}

/** One category with everything its studio page needs. */
export async function getCategoryBySlug(slug: string) {
  const all = await getCategories();
  const index = all.findIndex((c) => c.slug === slug);
  if (index < 0) return undefined;
  const { artworks } = await loadCatalog();
  return {
    category: all[index],
    artworks: artworks.filter((a) => a.category === slug).map(toArtwork),
    /** the next studio along, for "Continue to the next studio" */
    next: all[(index + 1) % all.length],
  };
}

export async function getArtistStories(): Promise<
  (ArtistStory & { artwork: Artwork })[]
> {
  const { stories, artworks } = await loadCatalog();
  return stories.map((s) => ({
    ...s,
    artwork: toArtwork(artworks.find((a) => a.id === s.featuredArtworkId)!),
  }));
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
      photos: ArtworkImage[];
    }
  | undefined
> {
  const { artworks, artists, reviews, categories } = await loadCatalog();
  const piece = artworks.find((a) => a.slug === slug);
  if (!piece) return undefined;
  const artist = artists.find((p) => p.slug === piece.artist.slug)!;
  // Related: same artist first, then same category, then anything else; never the piece itself
  const others = artworks.filter((a) => a.id !== piece.id);
  const related = [
    ...others.filter((a) => a.artist.slug === piece.artist.slug),
    ...others.filter(
      (a) =>
        a.artist.slug !== piece.artist.slug && a.category === piece.category,
    ),
    ...others.filter(
      (a) =>
        a.artist.slug !== piece.artist.slug && a.category !== piece.category,
    ),
  ]
    .slice(0, 3)
    .map(toArtwork);
  return {
    artwork: toArtwork(piece),
    detail: piece.detail,
    artist,
    reviews: reviews.filter((r) => r.artworkId === piece.id),
    related,
    categoryName: categories.find((c) => c.slug === piece.category)?.name ?? "",
    photos: piece.extraImages,
  };
}

export async function getArtists(): Promise<
  (ArtistProfile & { works: Artwork[] })[]
> {
  const { artists, artworks } = await loadCatalog();
  return artists.map((p) => ({
    ...p,
    works: artworks.filter((a) => a.artist.slug === p.slug).map(toArtwork),
  }));
}

/** Reviews of an artist's pieces, newest first, with the piece they're about (Stage 11b). */
export async function getArtistReviews(slug: string) {
  const { artworks, reviews } = await loadCatalog();
  const mine = new Map(artworks.filter((a) => a.artist.slug === slug).map((a) => [a.id, a]));
  return reviews
    .filter((r) => mine.has(r.artworkId))
    .map((r) => ({ ...r, artwork: { slug: mine.get(r.artworkId)!.slug, title: mine.get(r.artworkId)!.title } }));
}

export async function getArtistBySlug(slug: string) {
  const all = await getArtists();
  return all.find((a) => a.slug === slug);
}

/** Artworks with the extra fields browsing and filters need.
    (Searching happens in the database: lib/data/search.ts.) */
export async function getBrowseItems() {
  const { artworks } = await loadCatalog();
  return artworks.map((a) => ({ ...toArtwork(a), kind: a.detail.kind }));
}
export type BrowseItem = Awaited<ReturnType<typeof getBrowseItems>>[number];

/** The choices offered in the filter bar: categories, artists and cities that have work on the wall. */
export async function getBrowseOptions() {
  const { categories, artworks } = await loadCatalog();
  const artistMap = new Map(
    artworks.map((a) => [a.artist.slug, a.artist.name]),
  );
  return {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    artists: [...artistMap]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    cities: [...new Set(artworks.map((a) => a.artist.city))].sort(),
  };
}

/** What the header needs on every page: the six worlds for the Categories
    menu (search suggestions come from /api/search). Kept small on purpose. */
export async function getSearchIndex() {
  const { artworks, categories } = await loadCatalog();
  return {
    categories: categories.map((c) => {
      const cover = artworks.find((a) => a.id === c.coverArtworkId);
      return {
        slug: c.slug,
        name: c.name,
        blurb: c.blurb,
        cover: cover
          ? {
              src: cover.image.src,
              width: cover.image.width,
              height: cover.image.height,
            }
          : undefined,
      };
    }),
  };
}
export type SearchIndex = Awaited<ReturnType<typeof getSearchIndex>>;
