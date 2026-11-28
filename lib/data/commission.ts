import "server-only";
import { createClient } from "@/lib/supabase/server";

/*
  COMMISSION (Stage 10d). Read with the person's own login: artists only see
  their own statements, admins see everyone's (database rules).
*/

export type StatementStatus = "open" | "submitted" | "settled" | "waived";

export interface Statement {
  id: string;
  month: string; // yyyy-mm-01
  codOrders: number;
  codSales: number;
  commission: number;
  dueDate: string; // yyyy-mm-dd
  status: StatementStatus;
  paidMethod: string | null;
  paidReference: string | null;
  submittedAt: string | null;
  settledAt: string | null;
  adminNote: string | null;
  /** days past the due date (0 if not late) */
  daysLate: number;
}

export interface PaymentDetails {
  easypaisaNumber: string | null;
  easypaisaName: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
}

const STATEMENT_FIELDS =
  "id, month, cod_orders, cod_sales, commission_pkr, due_date, status, paid_method, paid_reference, submitted_at, settled_at, admin_note";

/** Today's date in Pakistan, yyyy-mm-dd. */
export function karachiToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
}

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

function toStatement(s: Record<string, unknown>, today: string): Statement {
  const status = s.status as StatementStatus;
  const late = status === "open" ? Math.max(0, daysBetween(s.due_date as string, today)) : 0;
  return {
    id: s.id as string,
    month: s.month as string,
    codOrders: s.cod_orders as number,
    codSales: s.cod_sales as number,
    commission: s.commission_pkr as number,
    dueDate: s.due_date as string,
    status,
    paidMethod: (s.paid_method as string | null) ?? null,
    paidReference: (s.paid_reference as string | null) ?? null,
    submittedAt: (s.submitted_at as string | null) ?? null,
    settledAt: (s.settled_at as string | null) ?? null,
    adminNote: (s.admin_note as string | null) ?? null,
    daysLate: late,
  };
}

export interface Earnings {
  statements: Statement[];
  thisMonth: { codOrders: number; codSales: number; commission: number };
  online: { orders: number; sales: number; commission: number };
  payTo: PaymentDetails | null;
  codBlocked: boolean;
  pausedForCommission: boolean;
}

export async function getMyEarnings(artistId: string): Promise<Earnings> {
  const supabase = await createClient();
  await supabase.rpc("tidy_orders"); // builds last month's statement, applies the late rules
  const today = karachiToday();
  const [{ data: st }, { data: cur }, { data: onl }, { data: pay }, { data: shop }] = await Promise.all([
    supabase.from("commission_statements").select(STATEMENT_FIELDS).eq("artist_id", artistId).order("month", { ascending: false }),
    supabase
      .from("orders")
      .select("subtotal, commission_pkr")
      .eq("artist_id", artistId)
      .eq("payment_method", "cod")
      .eq("status", "delivered")
      .is("statement_id", null),
    supabase
      .from("orders")
      .select("subtotal, commission_pkr")
      .eq("artist_id", artistId)
      .eq("payment_method", "online")
      .eq("status", "delivered"),
    supabase.from("payment_details").select("easypaisa_number, easypaisa_name, pay_link_url, pay_link_label").eq("id", 1).maybeSingle(),
    supabase.from("artist_profiles").select("cod_blocked, paused_for_commission").eq("id", artistId).maybeSingle(),
  ]);
  const sum = (rows: { subtotal: number; commission_pkr: number }[] | null) => ({
    n: rows?.length ?? 0,
    sales: (rows ?? []).reduce((t, r) => t + r.subtotal, 0),
    commission: (rows ?? []).reduce((t, r) => t + r.commission_pkr, 0),
  });
  const c = sum(cur);
  const o = sum(onl);
  return {
    statements: (st ?? []).map((s) => toStatement(s as Record<string, unknown>, today)),
    thisMonth: { codOrders: c.n, codSales: c.sales, commission: c.commission },
    online: { orders: o.n, sales: o.sales, commission: o.commission },
    payTo: pay
      ? {
          easypaisaNumber: pay.easypaisa_number,
          easypaisaName: pay.easypaisa_name,
          linkUrl: pay.pay_link_url,
          linkLabel: pay.pay_link_label,
        }
      : null,
    codBlocked: shop?.cod_blocked ?? false,
    pausedForCommission: shop?.paused_for_commission ?? false,
  };
}

/** For the dashboard banner: the most urgent unpaid statement, if any. */
export async function getMyCommissionAlert(artistId: string): Promise<Statement | null> {
  const supabase = await createClient();
  await supabase.rpc("tidy_orders");
  const { data } = await supabase
    .from("commission_statements")
    .select(STATEMENT_FIELDS)
    .eq("artist_id", artistId)
    .eq("status", "open")
    .order("due_date")
    .limit(1)
    .maybeSingle();
  return data ? toStatement(data as Record<string, unknown>, karachiToday()) : null;
}

export interface AdminStatement extends Statement {
  artist: { id: string; name: string; slug: string; codBlocked: boolean; paused: boolean };
}

/** Every statement for the admin: payments to check first, then unpaid by due date, then finished. */
export async function getAdminStatements(): Promise<AdminStatement[]> {
  const supabase = await createClient();
  await supabase.rpc("tidy_orders");
  const today = karachiToday();
  const { data, error } = await supabase
    .from("commission_statements")
    .select(`${STATEMENT_FIELDS}, artist:artist_profiles!inner(id, name, slug, cod_blocked, paused_for_commission)`)
    .order("due_date", { ascending: true })
    .limit(500);
  if (error) throw new Error(`Could not load statements: ${error.message}`);
  const rank: Record<StatementStatus, number> = { submitted: 0, open: 1, settled: 2, waived: 2 };
  return (data ?? [])
    .map((s) => {
      const a = (Array.isArray(s.artist) ? s.artist[0] : s.artist) as {
        id: string;
        name: string;
        slug: string;
        cod_blocked: boolean;
        paused_for_commission: boolean;
      };
      return {
        ...toStatement(s as Record<string, unknown>, today),
        artist: { id: a.id, name: a.name, slug: a.slug, codBlocked: a.cod_blocked, paused: a.paused_for_commission },
      };
    })
    .sort((x, y) => rank[x.status] - rank[y.status] || (x.status === "settled" || x.status === "waived" ? y.month.localeCompare(x.month) : 0));
}

export async function getPaymentDetails(): Promise<PaymentDetails> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payment_details")
    .select("easypaisa_number, easypaisa_name, pay_link_url, pay_link_label")
    .eq("id", 1)
    .maybeSingle();
  return {
    easypaisaNumber: data?.easypaisa_number ?? null,
    easypaisaName: data?.easypaisa_name ?? null,
    linkUrl: data?.pay_link_url ?? null,
    linkLabel: data?.pay_link_label ?? null,
  };
}

export function monthName(month: string) {
  return new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(month + "T00:00:00Z"));
}

export function dayName(date: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(date + "T00:00:00Z"),
  );
}
