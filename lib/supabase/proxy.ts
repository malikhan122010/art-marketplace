import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

/*
  Keeps a logged-in visitor's session fresh. Login sessions expire after a
  while; on each request this swaps an expiring session for a new one and
  writes the new login cookies onto the response.

  Visitors who aren't logged in have no Supabase cookies, so for them this
  does nothing at all (and public pages stay fast).
*/
export async function updateSession(request: NextRequest) {
  const hasSession = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
  if (!hasSession) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Checks the session with Supabase and refreshes it if needed. Do not put
  // code between creating the client and this call.
  await supabase.auth.getUser();
  return response;
}
