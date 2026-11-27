import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/*
  Supabase connection for code that runs on our SERVER
  (Server Components, Server Actions, Route Handlers).
  It reads the visitor's login cookie, so the database knows who is asking.
  Create a new one per request; never share it between visitors.

  Note: reading cookies makes a page dynamic (rendered per visit). Stage 7
  will decide where that's needed and keep public gallery pages static.
*/
export async function createClient() {
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies can't be changed.
          // Safe to ignore: login sessions are refreshed by the proxy added in Stage 7.
        }
      },
    },
  });
}
