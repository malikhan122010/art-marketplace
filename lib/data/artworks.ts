import type { Artwork } from "@/lib/types";
import { sampleArtworks } from "./sample-artworks";

/*
  The ONE place pages get artwork from.
  Today: sample data. Stage 7: these functions will query Supabase instead,
  and no page needs to change.
*/

export async function getArtworks(): Promise<Artwork[]> {
  return sampleArtworks;
}

export async function getArtworkBySlug(slug: string): Promise<Artwork | undefined> {
  return sampleArtworks.find((a) => a.slug === slug);
}
