import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/*
  Supabase connection for code that runs in the visitor's BROWSER
  (Client Components, marked "use client").
  It uses the publishable key, so it can only do what our database
  security rules (Row Level Security) allow.
*/
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
