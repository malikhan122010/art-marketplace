import "server-only";
import { createClient } from "@/lib/supabase/server";

/*
  PROBLEM REPORTS (Stage 11d). Read with the person's own login: the buyer,
  the order's artist and admins only. Photos are private → signed links.
*/

export type IssueStatus = "open" | "disputed" | "return_requested" | "returning" | "refunded" | "rejected" | "withdrawn";

export interface Issue {
  id: string;
  orderId: string;
  orderNumber: string;
  orderTotal: number;
  method: "cod" | "online";
  itemTitles: string[];
  artistName: string;
  reason: "damaged" | "not_as_described";
  details: string;
  photos: string[];
  status: IssueStatus;
  artistResponse: string | null;
  adminNote: string | null;
  returnCourier: string | null;
  returnTracking: string | null;
  refundPkr: number | null;
  createdAt: string;
  events: { role: string; body: string; at: string }[];
}

const FIELDS =
  "id, order_id, reason, details, photo_paths, status, artist_response, admin_note, return_courier, return_tracking, refund_pkr, created_at, order:orders!inner(order_number, total, payment_method, items:order_items(title)), artist:artist_profiles!inner(name), events:issue_events(role, body, at)";

async function toIssues(rows: Record<string, unknown>[]): Promise<Issue[]> {
  if (!rows.length) return [];
  const supabase = await createClient();
  const paths = rows.flatMap((r) => (r.photo_paths as string[]) ?? []);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from("issue-photos").createSignedUrls(paths, 3600);
    for (const l of data ?? []) if (l.path && l.signedUrl) signed.set(l.path, l.signedUrl);
  }
  return rows.map((r) => {
    const o = (Array.isArray(r.order) ? r.order[0] : r.order) as {
      order_number: string;
      total: number;
      payment_method: "cod" | "online";
      items: { title: string }[] | null;
    };
    const a = (Array.isArray(r.artist) ? r.artist[0] : r.artist) as { name: string };
    return {
      id: r.id as string,
      orderId: r.order_id as string,
      orderNumber: o.order_number,
      orderTotal: o.total,
      method: o.payment_method,
      itemTitles: (o.items ?? []).map((i) => i.title),
      artistName: a.name,
      reason: r.reason as Issue["reason"],
      details: r.details as string,
      photos: ((r.photo_paths as string[]) ?? []).map((p) => signed.get(p)).filter((u): u is string => !!u),
      status: r.status as IssueStatus,
      artistResponse: (r.artist_response as string | null) ?? null,
      adminNote: (r.admin_note as string | null) ?? null,
      returnCourier: (r.return_courier as string | null) ?? null,
      returnTracking: (r.return_tracking as string | null) ?? null,
      refundPkr: (r.refund_pkr as number | null) ?? null,
      createdAt: r.created_at as string,
      events: ((r.events as { role: string; body: string; at: string }[]) ?? []).sort((x, y) => x.at.localeCompare(y.at)),
    };
  });
}

export async function getIssueForOrder(orderId: string): Promise<Issue | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("order_issues").select(FIELDS).eq("order_id", orderId).maybeSingle();
  return data ? (await toIssues([data as Record<string, unknown>]))[0] : null;
}

export async function getShopIssues(artistId: string): Promise<Issue[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("order_issues")
    .select(FIELDS)
    .eq("artist_id", artistId)
    .order("created_at", { ascending: false })
    .limit(100);
  return toIssues((data ?? []) as Record<string, unknown>[]);
}

export async function getAdminIssues(): Promise<Issue[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("order_issues").select(FIELDS).order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(`Could not load problem reports: ${error.message}`);
  const rank: Record<IssueStatus, number> = { disputed: 0, open: 1, returning: 2, return_requested: 3, refunded: 4, rejected: 4, withdrawn: 4 };
  return (await toIssues((data ?? []) as Record<string, unknown>[])).sort((a, b) => rank[a.status] - rank[b.status]);
}

export const OPEN_ISSUE: IssueStatus[] = ["open", "disputed", "return_requested", "returning"];
