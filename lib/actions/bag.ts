"use server";

import { getBagLines, type BagLine } from "@/lib/data/artworks";
import { getPlatformSettings } from "@/lib/data/settings";

/*
  Live details for the pieces in a visitor's bag (Stage 10a). Public data
  only (the same as on the artwork pages), so no login is needed. The bag
  only sends piece addresses; prices come from the gallery itself.
*/
export async function loadBag(
  slugs: string[],
): Promise<{ lines: BagLine[]; codMaxPKR: number }> {
  const clean = [
    ...new Set(
      (Array.isArray(slugs) ? slugs : []).filter(
        (s) => typeof s === "string" && /^[a-z0-9-]{1,80}$/.test(s),
      ),
    ),
  ].slice(0, 30);
  const [lines, settings] = await Promise.all([
    getBagLines(clean),
    getPlatformSettings(),
  ]);
  return { lines, codMaxPKR: settings.codMaxPKR };
}
