import type { BrowseItem } from "@/lib/data/artworks";

/*
  BROWSING RULES (BLUEPRINT §4b) — search, filters and sorting.
  Everything is stored in the web address (e.g. ?category=paintings&price=under-25k&sort=newest)
  so a filtered view can be bookmarked, shared, and undone with the back button.
  Stage 7 moves the actual searching into the database; these names stay the same.
*/

export const PRICE_BANDS = [
  { value: "under-15k", label: "Under Rs 15,000", min: 0, max: 15000 },
  { value: "15k-50k", label: "Rs 15,000 – 50,000", min: 15000, max: 50000 },
  { value: "50k-100k", label: "Rs 50,000 – 100,000", min: 50000, max: 100000 },
  { value: "over-100k", label: "Over Rs 100,000", min: 100000, max: Infinity },
] as const;

export const KINDS = [
  { value: "original", label: "Originals" },
  { value: "print", label: "Signed prints" },
  { value: "handmade", label: "Handmade pieces" },
] as const;

/** Kinds of work inside Handmade Crafts (BLUEPRINT §4b, D21). Shown only
    when browsing Crafts. ?craft=woodwork is where old Woodwork links land. */
export const CRAFTS = [
  { value: "woodwork", label: "Woodwork & carving" },
  { value: "pottery", label: "Pottery & ceramics" },
  { value: "embroidery", label: "Embroidery & textiles" },
  { value: "resin", label: "Resin" },
  { value: "paper", label: "Paper & cardboard" },
] as const;

export const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export interface BrowseFilters {
  q: string;
  category: string;
  craft: string;
  kind: string;
  price: string;
  artist: string;
  city: string;
  cod: boolean;
  custom: boolean;
  sort: string;
}

export const EMPTY_FILTERS: BrowseFilters = {
  q: "",
  category: "",
  craft: "",
  kind: "",
  price: "",
  artist: "",
  city: "",
  cod: false,
  custom: false,
  sort: "featured",
};

export function readFilters(params: URLSearchParams): BrowseFilters {
  return {
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    craft: params.get("craft") ?? "",
    kind: params.get("type") ?? "",
    price: params.get("price") ?? "",
    artist: params.get("artist") ?? "",
    city: params.get("city") ?? "",
    cod: params.get("cod") === "1",
    custom: params.get("custom") === "1",
    sort: params.get("sort") ?? "featured",
  };
}

export function writeFilters(f: BrowseFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.craft) p.set("craft", f.craft);
  if (f.kind) p.set("type", f.kind);
  if (f.price) p.set("price", f.price);
  if (f.artist) p.set("artist", f.artist);
  if (f.city) p.set("city", f.city);
  if (f.cod) p.set("cod", "1");
  if (f.custom) p.set("custom", "1");
  if (f.sort && f.sort !== "featured") p.set("sort", f.sort);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
  Filters and sorts the pieces. When there's a search, `ranked` is the list of
  matching slugs from the database (best first, see lib/data/search.ts): only
  those pieces are kept, and "Featured" order becomes best-match order.
*/
export function applyFilters(
  items: BrowseItem[],
  f: BrowseFilters,
  ranked?: string[] | null,
): BrowseItem[] {
  const band = PRICE_BANDS.find((b) => b.value === f.price);
  const rank =
    f.q && ranked ? new Map(ranked.map((slug, i) => [slug, i])) : null;
  const result = items.filter(
    (a) =>
      (!rank || rank.has(a.slug)) &&
      (!f.category || a.category === f.category) &&
      (!f.craft || a.craft === f.craft) &&
      (!f.kind || a.kind === f.kind) &&
      (!band || (a.pricePKR >= band.min && a.pricePKR < band.max)) &&
      (!f.artist || a.artist.slug === f.artist) &&
      (!f.city || a.artist.city === f.city) &&
      (!f.cod || a.codAvailable) &&
      (!f.custom || a.customOrders),
  );
  if (rank && (!f.sort || f.sort === "featured"))
    result.sort((a, b) => rank.get(a.slug)! - rank.get(b.slug)!);
  // promoted pieces (a paid boost is running, D75) first in the default order; searches keep relevance
  if (!rank && (!f.sort || f.sort === "featured"))
    result.sort((a, b) => Number(!!b.promoted) - Number(!!a.promoted));
  if (f.sort === "newest")
    result.sort((a, b) => b.listedAt.localeCompare(a.listedAt));
  if (f.sort === "price-asc") result.sort((a, b) => a.pricePKR - b.pricePKR);
  if (f.sort === "price-desc") result.sort((a, b) => b.pricePKR - a.pricePKR);
  return result;
}

/** How many filters are switched on (shown on the mobile button). Sort and search don't count. */
export function countActive(f: BrowseFilters, lockedCategory?: string) {
  return [
    !lockedCategory && f.category,
    f.craft,
    f.kind,
    f.price,
    f.artist,
    f.city,
    f.cod,
    f.custom,
  ].filter(Boolean).length;
}
