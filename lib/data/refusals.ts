import "server-only";
import { createClient } from "@/lib/supabase/server";

/* REFUSED COD PARCELS for the admin (Stage 12b, D53). Admins only (database rules). */

export interface Refusal {
  id: string;
  phone: string;
  orderNumber: string;
  shipName: string;
  shipCity: string;
  artistName: string;
  amount: number;
  artistNote: string | null;
  status: "reported" | "confirmed" | "dismissed" | "cleared";
  adminNote: string | null;
  createdAt: string;
}

export interface PhoneSummary {
  phone: string;
  confirmed: number;
  reported: number;
  total: number;
  blocked: boolean;
  lastName: string;
}

export async function getAdminRefusals(): Promise<{ toReview: Refusal[]; phones: PhoneSummary[]; recent: Refusal[] }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cod_refusals")
    .select(
      "id, phone, amount, artist_note, status, admin_note, created_at, order:orders!inner(order_number, ship_name, ship_city), artist:artist_profiles!inner(name)",
    )
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Could not load refusals: ${error.message}`);
  const rows: Refusal[] = (data ?? []).map((r) => {
    const o = (Array.isArray(r.order) ? r.order[0] : r.order) as { order_number: string; ship_name: string; ship_city: string };
    const a = (Array.isArray(r.artist) ? r.artist[0] : r.artist) as { name: string };
    return {
      id: r.id,
      phone: r.phone,
      orderNumber: o.order_number,
      shipName: o.ship_name,
      shipCity: o.ship_city,
      artistName: a.name,
      amount: r.amount,
      artistNote: r.artist_note,
      status: r.status,
      adminNote: r.admin_note,
      createdAt: r.created_at,
    };
  });
  const byPhone = new Map<string, PhoneSummary>();
  for (const r of rows) {
    const p = byPhone.get(r.phone) ?? { phone: r.phone, confirmed: 0, reported: 0, total: 0, blocked: false, lastName: r.shipName };
    p.total += 1;
    if (r.status === "confirmed") p.confirmed += 1;
    if (r.status === "reported") p.reported += 1;
    byPhone.set(r.phone, p);
  }
  const phones = [...byPhone.values()]
    .map((p) => ({ ...p, blocked: p.confirmed >= 3 }))
    .filter((p) => p.confirmed > 0 || p.reported > 0)
    .sort((x, y) => y.confirmed - x.confirmed || y.reported - x.reported);
  return {
    toReview: rows.filter((r) => r.status === "reported").reverse(),
    phones,
    recent: rows.filter((r) => r.status !== "reported").slice(0, 40),
  };
}
