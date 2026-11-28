"use client";

import { useSyncExternalStore } from "react";

/*
  THE BAG (Stage 10a, D41). Kept on this device (localStorage), so it works
  before logging in and is still there after. It only stores WHICH pieces
  and how many; prices, stock and shipping are always read fresh from the
  gallery (and checked again by the database at checkout), so a bag can
  never set its own price.
*/

export interface BagEntry {
  slug: string;
  qty: number;
}

const KEY = "bag-v1";
const MAX_LINES = 30;
const listeners = new Set<() => void>();
let cache: BagEntry[] | null = null;
let cacheRaw: string | null = null;

function read(): BagEntry[] {
  if (typeof localStorage === "undefined") return [];
  const raw = localStorage.getItem(KEY) ?? "[]";
  if (cache && raw === cacheRaw) return cache; // same answer → no re-render loop
  try {
    const parsed = JSON.parse(raw);
    cache = Array.isArray(parsed)
      ? parsed
          .filter(
            (e) =>
              e &&
              typeof e.slug === "string" &&
              /^[a-z0-9-]{1,80}$/.test(e.slug),
          )
          .map((e) => ({
            slug: e.slug,
            qty: Math.max(1, Math.min(100, Math.floor(Number(e.qty) || 1))),
          }))
          .slice(0, MAX_LINES)
      : [];
  } catch {
    cache = [];
  }
  cacheRaw = raw;
  return cache;
}

function write(entries: BagEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_LINES)));
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn); // other tabs
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

const EMPTY: BagEntry[] = [];

/** The bag's contents (empty on the server, real in the browser). */
export function useBag(): BagEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Number of pieces in the bag, for the header badge. */
export function useBagCount(): number {
  return useBag().reduce((n, e) => n + e.qty, 0);
}

/** Adds a piece (or more of it), never more than `max` (its stock). */
export function addToBag(slug: string, max: number, qty = 1) {
  const entries = [...read()];
  const i = entries.findIndex((e) => e.slug === slug);
  if (i >= 0) entries[i] = { slug, qty: Math.min(max, entries[i].qty + qty) };
  else entries.push({ slug, qty: Math.min(max, qty) });
  write(entries);
}

export function setBagQty(slug: string, qty: number) {
  write(
    read().map((e) =>
      e.slug === slug ? { ...e, qty: Math.max(1, Math.floor(qty)) } : e,
    ),
  );
}

export function removeFromBag(slug: string) {
  write(read().filter((e) => e.slug !== slug));
}

export function clearBag(slugs?: string[]) {
  write(slugs ? read().filter((e) => !slugs.includes(e.slug)) : []);
}

export function bagHas(entries: BagEntry[], slug: string) {
  return entries.some((e) => e.slug === slug);
}
