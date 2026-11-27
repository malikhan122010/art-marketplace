import type { NextRequest } from "next/server";
import { cleanQuery, searchSuggestions } from "@/lib/data/search";

/*
  GET /api/search?q=walnut
  Used by the header search panel (suggestions) and Explore (ranked results).
  Read-only, public data only; the database rules decide what can be found.
*/
export async function GET(request: NextRequest) {
  const q = cleanQuery(request.nextUrl.searchParams.get("q"));
  if (!q) {
    return Response.json({
      q,
      artworkSlugs: [],
      artworks: [],
      artists: [],
      categories: [],
    });
  }
  try {
    const results = await searchSuggestions(q);
    return Response.json(results, {
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch {
    return Response.json(
      { error: "Search is unavailable right now. Please try again." },
      { status: 503 },
    );
  }
}
