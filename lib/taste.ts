"use client";

/*
  WHAT THIS VISITOR LIKES (D77), remembered on their own device only.
  Each kind of art they show interest in gets points: opening a piece (3),
  saving it to the wishlist (4), putting it in the bag (5), opening its
  category in the wall room (1). Older interest fades a little every time,
  so recent taste counts most. Explore uses it to show those kinds first.

  Stored in the browser (localStorage "taste"); it is never sent to us.
  "Reset" on Explore clears it. No tracking or advertising.
*/

const KEY = "taste";
const FADE = 0.92; // each new interest makes the older ones count a little less
const EVENT = "taste-change";

export type Taste = Record<string, number>;

export function readTaste(): Taste {
  if (typeof window === "undefined") return {};
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return t && typeof t === "object" ? (t as Taste) : {};
  } catch {
    return {};
  }
}

/** note interest in a kind of art (a category slug) */
export function noteTaste(category: string | undefined, points: number) {
  if (!category || typeof window === "undefined") return;
  const t = readTaste();
  for (const k of Object.keys(t)) t[k] = Math.round(t[k] * FADE * 100) / 100;
  t[category] = Math.min(100, (t[category] ?? 0) + points);
  try {
    localStorage.setItem(KEY, JSON.stringify(t));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // private mode / storage full: simply don't personalise
  }
}

export function resetTaste() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

/** true once someone has shown enough interest for the order to change */
export function hasTaste(t: Taste) {
  return Object.values(t).some((v) => v >= 3);
}

/**
 * The same pieces, with the kinds this visitor likes first. Promoted pieces
 * (paid boosts, D75) stay at the very front; within a kind the usual order
 * is kept.
 */
export function sortByTaste<T extends { category: string; promoted?: boolean }>(items: T[], t: Taste): T[] {
  const score = (c: string) => t[c] ?? 0;
  return items
    .map((a, i) => ({ a, i }))
    .sort((x, y) => Number(!!y.a.promoted) - Number(!!x.a.promoted) || score(y.a.category) - score(x.a.category) || x.i - y.i)
    .map((x) => x.a);
}

export const TASTE_EVENT = EVENT;
