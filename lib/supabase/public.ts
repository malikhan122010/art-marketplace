import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/*
  Supabase connection for PUBLIC gallery data, used on our server.
  It never reads login cookies, so pages built from it can be saved ready-made
  and served instantly ("use cache"). The database rules (RLS) only let it see
  what any visitor may see: published artworks by approved artists.
*/
export function createPublicClient() {
  const { url, key } = supabaseEnv();
  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
