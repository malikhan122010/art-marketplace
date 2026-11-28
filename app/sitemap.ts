import type { MetadataRoute } from "next";
import { getArtists, getArtworks, getCategories } from "@/lib/data/artworks";
import { site } from "@/lib/site";

/*
  SITEMAP (Stage 13b): every public page Google should know about — the
  gallery, all six worlds, every artwork and artist, and the help/legal
  pages. Private areas (account, bag, checkout, dashboard, admin) are left out.
*/
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [artworks, artists, categories] = await Promise.all([getArtworks(), getArtists(), getCategories()]);
  const u = (path: string) => `${site.url}${path}`;
  const fixed: MetadataRoute.Sitemap = [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    { url: u("/explore"), changeFrequency: "daily", priority: 0.9 },
    { url: u("/artists"), changeFrequency: "weekly", priority: 0.8 },
    { url: u("/custom"), changeFrequency: "weekly", priority: 0.7 },
    { url: u("/sell"), changeFrequency: "monthly", priority: 0.6 },
    ...["/about", "/contact", "/help/shipping", "/help/cash-on-delivery", "/help/returns", "/help/custom-orders"].map((p) => ({
      url: u(p),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...["/terms", "/privacy", "/seller-agreement"].map((p) => ({ url: u(p), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
  return [
    ...fixed,
    ...categories.map((c) => ({ url: u(`/category/${c.slug}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...artworks.map((a) => ({
      url: u(`/artwork/${a.slug}`),
      lastModified: a.listedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...artists.map((a) => ({ url: u(`/artists/${a.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
