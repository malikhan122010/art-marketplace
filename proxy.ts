import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/*
  Runs before pages load (Next.js "proxy", formerly "middleware").
  Its only job: keep logged-in visitors' sessions fresh (lib/supabase/proxy.ts).
  Who may see a page is decided on the page itself and by the database rules,
  never only here.
*/
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // every page, but not static files, images or the search API
  matcher: [
    "/((?!_next/static|_next/image|api/search|favicon.ico|samples/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
};
