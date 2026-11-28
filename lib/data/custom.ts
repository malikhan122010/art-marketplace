import "server-only";
import { createClient } from "@/lib/supabase/server";

/*
  CUSTOM REQUESTS (Stage 11c). Read with the person's own login: the buyer,
  the artist and admins only ever see the requests they're part of.
  Photos are private, so they get short-lived signed links (1 hour).
*/

export type CustomStatus =
  | "requested"
  | "quoted"
  | "accepted"
  | "in_progress"
  | "ready"
  | "ordered"
  | "completed"
  | "declined"
  | "cancelled";

export interface CustomSummary {
  id: string;
  number: string;
  title: string;
  status: CustomStatus;
  artist: { name: string; slug: string };
  quotePrice: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomUpdate {
  id: string;
  role: "buyer" | "artist" | "system";
  body: string | null;
  photo: string | null;
  at: string;
}

export interface CustomDetail extends CustomSummary {
  buyerId: string;
  brief: string;
  sizeText: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  wantedBy: string | null;
  shipCity: string | null;
  refs: string[];
  quote: { price: number; depositPct: number; deposit: number; shipping: number; days: number; note: string | null; at: string } | null;
  depositStatus: "none" | "paid" | "refunded" | "kept";
  orderId: string | null;
  closeReason: string | null;
  closedBy: string | null;
  updates: CustomUpdate[];
}

const SUMMARY = "id, number, title, status, quote_price, created_at, updated_at, artist:artist_profiles!inner(name, slug)";

function toSummary(r: Record<string, unknown>): CustomSummary {
  const a = (Array.isArray(r.artist) ? r.artist[0] : r.artist) as { name: string; slug: string };
  return {
    id: r.id as string,
    number: r.number as string,
    title: r.title as string,
    status: r.status as CustomStatus,
    artist: a,
    quotePrice: (r.quote_price as number | null) ?? null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export async function getMyCustomRequests(userId: string): Promise<CustomSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("custom_requests")
    .select(SUMMARY)
    .eq("buyer_id", userId)
    .order("updated_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((r) => toSummary(r as Record<string, unknown>));
}

export async function getShopCustomRequests(artistId: string): Promise<CustomSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("custom_requests")
    .select(SUMMARY)
    .eq("artist_id", artistId)
    .order("updated_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((r) => toSummary(r as Record<string, unknown>));
}

export async function getCustomRequest(id: string): Promise<CustomDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  await supabase.rpc("tidy_orders"); // a payment that ran out of time puts the request back to "ready"
  const { data: r } = await supabase
    .from("custom_requests")
    .select(
      `${SUMMARY}, buyer_id, brief, size_text, budget_min, budget_max, wanted_by, ship_city, ref_paths, quote_price, quote_deposit_pct, quote_shipping, quote_days, quote_note, quoted_at, deposit_pkr, deposit_status, order_id, close_reason, closed_by`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!r) return null;
  const { data: ups } = await supabase
    .from("custom_updates")
    .select("id, role, body, photo_path, at")
    .eq("request_id", id)
    .order("at");

  // one batch of signed links for every private photo on the page
  const paths = [...((r.ref_paths as string[]) ?? []), ...(ups ?? []).map((u) => u.photo_path).filter(Boolean)] as string[];
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: links } = await supabase.storage.from("custom-files").createSignedUrls(paths, 3600);
    for (const l of links ?? []) if (l.path && l.signedUrl) signed.set(l.path, l.signedUrl);
  }

  return {
    ...toSummary(r as Record<string, unknown>),
    buyerId: r.buyer_id,
    brief: r.brief,
    sizeText: r.size_text,
    budgetMin: r.budget_min,
    budgetMax: r.budget_max,
    wantedBy: r.wanted_by,
    shipCity: r.ship_city,
    refs: ((r.ref_paths as string[]) ?? []).map((p) => signed.get(p)).filter((u): u is string => !!u),
    quote:
      r.quote_price != null
        ? {
            price: r.quote_price,
            depositPct: r.quote_deposit_pct,
            deposit: r.deposit_pkr,
            shipping: r.quote_shipping ?? 0,
            days: r.quote_days,
            note: r.quote_note,
            at: r.quoted_at,
          }
        : null,
    depositStatus: r.deposit_status,
    orderId: r.order_id,
    closeReason: r.close_reason,
    closedBy: r.closed_by,
    updates: (ups ?? []).map((u) => ({
      id: u.id,
      role: u.role,
      body: u.body,
      photo: u.photo_path ? (signed.get(u.photo_path) ?? null) : null,
      at: u.at,
    })),
  };
}
