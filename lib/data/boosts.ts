import "server-only";
import { imageSrc } from "@/lib/data/artworks";
import { createClient } from "@/lib/supabase/server";

/*
  BOOSTS (D75): an artist pays on Easypaisa to show a piece first in its
  category and on Explore for a set time, tagged "Promoted". The database
  (artwork_boosts) only lets artists see their own and admins see all.
*/

export type BoostStatus = "submitted" | "active" | "rejected";

export interface Boost {
  id: string;
  artworkId: string;
  title: string;
  slug: string;
  image: { src: string; width: number; height: number; alt: string } | null;
  artist: { name: string; slug: string };
  price: number;
  days: number;
  reference: string;
  status: BoostStatus;
  startsAt: string | null;
  endsAt: string | null;
  adminNote: string | null;
  createdAt: string;
}

const FIELDS =
  "id, artwork_id, price_pkr, days, paid_reference, status, starts_at, ends_at, admin_note, created_at, artwork:artworks!artwork_boosts_artwork_id_fkey(title, slug, images:artwork_images(src, width, height, alt, sort_order)), artist:artist_profiles!artwork_boosts_artist_id_fkey(name, slug)";

function toBoost(r: Record<string, unknown>): Boost {
  const w = (r.artwork ?? {}) as { title?: string; slug?: string; images?: { src: string; width: number; height: number; alt: string; sort_order: number }[] };
  const a = (r.artist ?? {}) as { name?: string; slug?: string };
  const first = [...(w.images ?? [])].sort((x, y) => x.sort_order - y.sort_order)[0];
  return {
    id: r.id as string,
    artworkId: r.artwork_id as string,
    title: w.title ?? "A piece",
    slug: w.slug ?? "",
    image: first ? { src: imageSrc(first.src), width: first.width, height: first.height, alt: first.alt } : null,
    artist: { name: a.name ?? "", slug: a.slug ?? "" },
    price: r.price_pkr as number,
    days: r.days as number,
    reference: r.paid_reference as string,
    status: r.status as BoostStatus,
    startsAt: (r.starts_at as string | null) ?? null,
    endsAt: (r.ends_at as string | null) ?? null,
    adminNote: (r.admin_note as string | null) ?? null,
    createdAt: r.created_at as string,
  };
}

/** The signed-in artist's boosts, newest first (row security limits it to their own). */
export async function getMyBoosts(): Promise<Boost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("artwork_boosts").select(FIELDS).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(`Could not load your boosts: ${error.message}`);
  return (data ?? []).map((r) => toBoost(r as Record<string, unknown>));
}

/** Admin: waiting for a check first (oldest first), then the latest decisions. */
export async function getAdminBoosts(): Promise<{ waiting: Boost[]; recent: Boost[] }> {
  const supabase = await createClient();
  const [waiting, recent] = await Promise.all([
    supabase.from("artwork_boosts").select(FIELDS).eq("status", "submitted").order("created_at", { ascending: true }),
    supabase.from("artwork_boosts").select(FIELDS).neq("status", "submitted").order("decided_at", { ascending: false }).limit(30),
  ]);
  if (waiting.error || recent.error) throw new Error(`Could not load boosts: ${(waiting.error ?? recent.error)!.message}`);
  return {
    waiting: (waiting.data ?? []).map((r) => toBoost(r as Record<string, unknown>)),
    recent: (recent.data ?? []).map((r) => toBoost(r as Record<string, unknown>)),
  };
}

export function boostDate(iso: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" }).format(new Date(iso));
}
