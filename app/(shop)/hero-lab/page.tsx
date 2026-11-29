import type { Metadata } from "next";
import { HeroLab } from "@/components/hero-lab/HeroLab";
import type { LabArtwork, LabData } from "@/components/hero-lab/types";
import {
  getArtists,
  getArtworks,
  getCategories,
  getFeaturedArtworks,
  getRecentArtworks,
  getTrendingArtworks,
} from "@/lib/data/artworks";
import type { Artwork } from "@/lib/types";

export const metadata: Metadata = {
  title: "Hero concepts (preview)",
  robots: { index: false, follow: false },
};

/*
  HERO LAB (/hero-lab): three proposed homepage heroes as working prototypes,
  built from the real catalogue, so the owner can compare them on desktop and
  phone before one replaces the current hero. Not linked from the site.
*/

function toLab(a: Artwork): LabArtwork {
  return {
    slug: a.slug,
    title: a.title,
    artist: a.artist.name,
    city: a.artist.city,
    price: a.pricePKR,
    mat: a.mat,
    palette: a.palette,
    image: { src: a.image.src, width: a.image.width, height: a.image.height, alt: a.image.alt },
  };
}

function unique(lists: Artwork[][]): Artwork[] {
  const seen = new Set<string>();
  const out: Artwork[] = [];
  for (const list of lists) {
    for (const a of list) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
    }
  }
  return out;
}

export default async function HeroLabPage() {
  const [all, featured, trending, recent, categories, artists] = await Promise.all([
    getArtworks(),
    getFeaturedArtworks(),
    getTrendingArtworks(),
    getRecentArtworks(6),
    getCategories(),
    getArtists(),
  ]);

  // a varied wall: different worlds first, then the curated rows, then the rest
  const byWorld = categories.map((c) => c.cover).filter(Boolean);
  const wall = unique([byWorld, featured, trending, recent, all]).slice(0, 6);
  // colourful pieces read best in the "window" (its wall takes their colours)
  const spotlight = unique([featured, trending, all]).filter((a) => a.palette.length >= 2).slice(0, 4);

  const data: LabData = {
    wall: wall.map(toLab),
    spotlight: spotlight.map(toLab),
    worlds: categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      blurb: c.blurb,
      studio: c.studio,
      count: c.count,
      cover: toLab(c.cover),
    })),
    artistCount: artists.length,
    artworkCount: all.length,
  };

  return <HeroLab data={data} />;
}
