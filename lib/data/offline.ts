import "server-only";
import { sampleArtworks } from "./sample-artworks";
import { sampleArtistStories, sampleCategories } from "./sample-content";
import {
  sampleArtists,
  sampleArtworkDetails,
  sampleReviews,
} from "./sample-details";

/*
  OFFLINE SAMPLE MODE — for working on the design on a computer without the
  Supabase key. Turn on with OFFLINE_SAMPLES=1 in .env.local.

  Only works under `next dev`: a real build (Vercel) always uses Supabase,
  even if the switch is left on by mistake.

  Public gallery pages then show the sample artworks from lib/data/sample-*.ts
  (the same ones the seed script loads into the database). Login, checkout,
  dashboard and admin pages still need Supabase and will not work offline.
*/
export function offlineMode(): boolean {
  return (
    process.env.OFFLINE_SAMPLES === "1" &&
    process.env.NODE_ENV === "development"
  );
}

// Same picks the seed script uses (scripts/generate-sample-seed.ts)
const FEATURED = ["a1", "a4", "a10"];
const TRENDING = ["a3", "a6", "a9"];

/** The sample data in the same shape loadCatalog() builds from the database. */
export function sampleCatalog() {
  const artworks = sampleArtworks.map((w, i) => {
    const f = FEATURED.indexOf(w.id);
    const t = TRENDING.indexOf(w.id);
    return {
      ...w,
      detail: sampleArtworkDetails[w.id],
      // keep the sample order, one second apart, like the seed script
      createdAt: new Date(Date.UTC(2026, 9, 1, 0, 0, i)).toISOString(),
      extraImages: [],
      featuredRank: f >= 0 ? f + 1 : null,
      trendingRank: t >= 0 ? t + 1 : null,
    };
  });
  return {
    artworks,
    categories: sampleCategories,
    artists: sampleArtists,
    stories: sampleArtistStories,
    reviews: sampleReviews.map((r, i) => ({
      ...r,
      id: `sample-review-${i + 1}`,
      photo: null,
      reply: null,
    })),
  };
}

/** Defaults from the database migrations (platform_settings). */
export const sampleSettings = { commissionRate: 0.02, codMaxPKR: 25000, boostPricePKR: 500, boostDays: 7 };

/** Simple word match for search while offline (the real search runs in the database). */
export function sampleSearch(q: string) {
  const words = q.toLowerCase().split(" ").filter(Boolean);
  const hits = (text: string) => {
    const t = text.toLowerCase();
    return words.every((w) => t.includes(w));
  };
  return {
    artworks: sampleArtworks
      .filter((a) =>
        hits(
          [a.title, a.artist.name, a.artist.city, a.medium, a.category, a.craft ?? ""].join(" "),
        ),
      )
      .map((a) => a.slug),
    artists: sampleArtists
      .filter((p) => hits([p.name, p.city, p.discipline].join(" ")))
      .map((p) => p.slug),
  };
}
