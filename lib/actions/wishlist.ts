"use server";

import { getArtworks } from "@/lib/data/artworks";
import type { Artwork } from "@/lib/types";

/*
  WISHLIST PAGE DATA (Stage 11a). The browser sends the saved ids (from the
  device or the account); this returns the pieces still in the gallery, in
  the order they were saved. Read from the public catalogue only.
*/
export async function loadWishlist(ids: unknown): Promise<{ artworks: Artwork[]; missing: string[] }> {
  const list = Array.isArray(ids)
    ? ids.filter((x): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200)
    : [];
  if (!list.length) return { artworks: [], missing: [] };
  const all = await getArtworks();
  const byId = new Map(all.map((a) => [a.id, a]));
  return {
    artworks: list.map((id) => byId.get(id)).filter((a): a is Artwork => !!a),
    missing: list.filter((id) => !byId.has(id)),
  };
}
