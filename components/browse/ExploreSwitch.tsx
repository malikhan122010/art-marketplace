"use client";

import { useSearchParams } from "next/navigation";

/*
  EXPLORE (D71): the wall room by default. When the address carries a search
  or a filter (the header search's "see all results", the homepage's
  "View all featured" / "trending" / "newest" links), the results list is
  shown instead, so those links still lead somewhere useful.
*/
const LIST_PARAMS = ["q", "category", "craft", "type", "price", "artist", "city", "cod", "custom", "sort", "collection"];

export function ExploreSwitch({ room, list }: { room: React.ReactNode; list: React.ReactNode }) {
  const params = useSearchParams();
  return LIST_PARAMS.some((k) => params.has(k)) ? list : room;
}
