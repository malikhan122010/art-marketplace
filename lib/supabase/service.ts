import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/*
  SERVER-ONLY "trusted" Supabase connection (Stage 12c). It uses the SECRET
  key, so it can run functions no visitor may run — today only
  confirm_online_payment, called after a payment company's message has been
  checked. Never import this into a page or anything that reaches a browser.

  The secret key lives only in .env.local / the hosting settings as
  SUPABASE_SECRET_KEY (never NEXT_PUBLIC_…, never in chat). Until it's set,
  this returns null and payment messages are refused.
*/
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
