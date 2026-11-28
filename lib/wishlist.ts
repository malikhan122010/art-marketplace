"use client";

import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

/*
  THE WISHLIST (Stage 11a, D52). A copy always lives on this device
  (localStorage) so the heart works instantly and before logging in. Once
  someone is logged in, the account is the real list:
    - first time on this device after logging in → the device list is
      merged into the account (nothing saved logged-out is lost);
    - after that the account list replaces the device copy on each visit,
      so removing a piece on the phone also removes it here;
    - logging out clears the device copy (it belongs to the account).
  Only artwork ids are stored; the database rules only let people touch
  their own rows.
*/

const KEY = "wishlist";
const OWNER = "wishlist-owner";
const UUID = /^[0-9a-f-]{36}$/i;
const listeners = new Set<() => void>();
let cache: string[] | null = null;
let cacheRaw: string | null = null;
let owner: string | null = null; // logged-in user id, once known
let started = false;

function read(): string[] {
  if (typeof localStorage === "undefined") return EMPTY;
  const raw = localStorage.getItem(KEY) ?? "[]";
  if (cache && raw === cacheRaw) return cache;
  try {
    const parsed = JSON.parse(raw);
    cache = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && UUID.test(x)).slice(0, 200) : [];
  } catch {
    cache = [];
  }
  cacheRaw = raw;
  return cache;
}

function write(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify([...new Set(ids)].slice(0, 200)));
  listeners.forEach((fn) => fn());
}

async function syncWith(userId: string | null) {
  const supabase = createClient();
  const savedOwner = localStorage.getItem(OWNER);
  if (!userId) {
    owner = null;
    if (savedOwner) {
      // logged out on this device: the list belonged to the account
      localStorage.removeItem(OWNER);
      write([]);
    }
    return;
  }
  const { data, error } = await supabase.from("wishlist_items").select("artwork_id").order("created_at");
  if (error) return; // keep the device copy; try again next visit
  const server = (data ?? []).map((r) => r.artwork_id as string);
  let list = server;
  if (savedOwner !== userId) {
    const extra = read().filter((id) => !server.includes(id));
    if (extra.length) {
      await supabase.from("wishlist_items").upsert(
        extra.map((artwork_id) => ({ artwork_id })),
        { onConflict: "user_id,artwork_id", ignoreDuplicates: true },
      );
      list = [...server, ...extra];
    }
    localStorage.setItem(OWNER, userId);
  }
  owner = userId;
  write(list);
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const supabase = createClient();
  supabase.auth.getSession().then(({ data }) => syncWith(data.session?.user.id ?? null));
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
      // run outside the auth callback (Supabase advises against awaiting inside it)
      setTimeout(() => syncWith(session?.user.id ?? null), 0);
    }
  });
}

function subscribe(fn: () => void) {
  start();
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

const EMPTY: string[] = [];

/** The saved artwork ids (empty on the server). */
export function useWishlist(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Save or unsave a piece. Updates the device at once and the account behind it. */
export async function toggleWishlist(artworkId: string): Promise<boolean> {
  if (!UUID.test(artworkId)) return false;
  const list = read();
  const saving = !list.includes(artworkId);
  write(saving ? [...list, artworkId] : list.filter((id) => id !== artworkId));
  if (owner) {
    const supabase = createClient();
    const { error } = saving
      ? await supabase.from("wishlist_items").insert({ artwork_id: artworkId })
      : await supabase.from("wishlist_items").delete().eq("artwork_id", artworkId);
    if (error && error.code !== "23505") {
      // put the device copy back so it matches the account
      write(saving ? read().filter((id) => id !== artworkId) : [...read(), artworkId]);
      return false;
    }
  }
  return true;
}

export function removeFromWishlist(ids: string[]) {
  const list = read().filter((id) => !ids.includes(id));
  write(list);
  if (owner && ids.length) {
    createClient().from("wishlist_items").delete().in("artwork_id", ids).then(() => {});
  }
}
