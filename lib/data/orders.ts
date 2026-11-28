import "server-only";
import { createClient } from "@/lib/supabase/server";
import { imageSrc } from "@/lib/data/artworks";

/*
  ORDERS as the buyer sees them (Stage 10b/10c). Read with the buyer's own
  login: the database rules only return their own checkouts and orders.
*/

export interface OrderView {
  id: string;
  number: string;
  status: string;
  method: "cod" | "online";
  subtotal: number;
  shipping: number;
  total: number;
  placedAt: string;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  courier: string | null;
  tracking: string | null;
  cancelReason: string | null;
  cancelledBy: string | null;
  refunded: boolean;
  confirmedAt: string | null;
  checkoutId: string;
  /** custom pieces: deposit already paid online (Stage 11c) */
  depositPkr: number;
  customRequestId: string | null;
  buyerId: string;
  ship: { name: string; phone: string; city: string; address: string; notes: string | null };
  artist: { name: string; slug: string; city: string };
  items: { artworkId: string | null; slug: string; title: string; kind: string; image: string | null; mat: string; price: number; qty: number }[];
  events: { status: string; note: string | null; at: string }[];
}

export interface CheckoutView {
  id: string;
  method: "cod" | "online";
  paymentStatus: string;
  itemsTotal: number;
  shippingTotal: number;
  grandTotal: number;
  expiresAt: string | null;
  createdAt: string;
  ship: { name: string; phone: string; city: string; address: string; notes: string | null };
  orders: OrderView[];
}

const ORDER_FIELDS =
  "id, order_number, status, payment_method, subtotal, shipping, total, placed_at, dispatched_at, delivered_at, courier, tracking_number, cancel_reason, cancelled_by, refunded_at, confirmed_at, checkout_id, buyer_id, deposit_pkr, custom_request_id, ship_name, ship_phone, ship_city, ship_address, ship_notes, artist:artist_profiles!inner(name, slug, city), items:order_items(artwork_id, slug, title, kind, image_src, mat, price_pkr, qty), events:order_events(status, note, at)";

function toOrder(o: Record<string, unknown>): OrderView {
  const artist = (Array.isArray(o.artist) ? o.artist[0] : o.artist) as OrderView["artist"];
  return {
    id: o.id as string,
    number: o.order_number as string,
    status: o.status as string,
    method: o.payment_method as OrderView["method"],
    subtotal: o.subtotal as number,
    shipping: o.shipping as number,
    total: o.total as number,
    placedAt: o.placed_at as string,
    dispatchedAt: (o.dispatched_at as string | null) ?? null,
    deliveredAt: (o.delivered_at as string | null) ?? null,
    courier: (o.courier as string | null) ?? null,
    tracking: (o.tracking_number as string | null) ?? null,
    cancelReason: (o.cancel_reason as string | null) ?? null,
    cancelledBy: (o.cancelled_by as string | null) ?? null,
    refunded: !!o.refunded_at,
    confirmedAt: (o.confirmed_at as string | null) ?? null,
    checkoutId: o.checkout_id as string,
    depositPkr: (o.deposit_pkr as number) ?? 0,
    customRequestId: (o.custom_request_id as string | null) ?? null,
    buyerId: o.buyer_id as string,
    ship: {
      name: o.ship_name as string,
      phone: o.ship_phone as string,
      city: o.ship_city as string,
      address: o.ship_address as string,
      notes: (o.ship_notes as string | null) ?? null,
    },
    artist,
    items: ((o.items as Record<string, unknown>[]) ?? []).map((i) => ({
      artworkId: (i.artwork_id as string | null) ?? null,
      slug: i.slug as string,
      title: i.title as string,
      kind: i.kind as string,
      image: i.image_src ? imageSrc(i.image_src as string) : null,
      mat: (i.mat as string) ?? "ivory",
      price: i.price_pkr as number,
      qty: i.qty as number,
    })),
    events: ((o.events as { status: string; note: string | null; at: string }[]) ?? []).sort((a, b) => a.at.localeCompare(b.at)),
  };
}

export async function getCheckout(checkoutId: string): Promise<CheckoutView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(checkoutId)) return null;
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("checkouts")
    .select("id, payment_method, payment_status, items_total, shipping_total, grand_total, expires_at, created_at, ship_name, ship_phone, ship_city, ship_address, ship_notes")
    .eq("id", checkoutId)
    .maybeSingle();
  if (!c) return null;
  const { data: orders } = await supabase.from("orders").select(ORDER_FIELDS).eq("checkout_id", checkoutId).order("order_number");
  return {
    id: c.id,
    method: c.payment_method,
    paymentStatus: c.payment_status,
    itemsTotal: c.items_total,
    shippingTotal: c.shipping_total,
    grandTotal: c.grand_total,
    expiresAt: c.expires_at,
    createdAt: c.created_at,
    ship: { name: c.ship_name, phone: c.ship_phone, city: c.ship_city, address: c.ship_address, notes: c.ship_notes },
    orders: (orders ?? []).map((o) => toOrder(o as Record<string, unknown>)),
  };
}

/** The address used on the buyer's last checkout, to prefill the next one. */
export async function getLastAddress(): Promise<{ name: string; phone: string; city: string; address: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("checkouts")
    .select("ship_name, ship_phone, ship_city, ship_address")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { name: data.ship_name, phone: data.ship_phone, city: data.ship_city, address: data.ship_address } : null;
}

/** Runs the order housekeeping (3-day and 14-day rules, expired payments). */
async function tidy(supabase: Awaited<ReturnType<typeof createClient>>) {
  await supabase.rpc("tidy_orders");
}

/** The logged-in buyer's orders, newest first. */
export async function getMyOrders(userId: string): Promise<OrderView[]> {
  const supabase = await createClient();
  await tidy(supabase);
  const { data } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .eq("buyer_id", userId)
    .neq("status", "awaiting_payment")
    .order("placed_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((o) => toOrder(o as Record<string, unknown>));
}

/** One order, for its buyer (or its artist / an admin: the rules decide). */
export async function getOrder(orderId: string): Promise<OrderView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const supabase = await createClient();
  await tidy(supabase);
  const { data } = await supabase.from("orders").select(ORDER_FIELDS).eq("id", orderId).maybeSingle();
  return data ? toOrder(data as Record<string, unknown>) : null;
}

/** Orders an artist must handle, newest first (unpaid online orders are hidden). */
export async function getShopOrders(artistId: string): Promise<OrderView[]> {
  const supabase = await createClient();
  await tidy(supabase);
  const { data } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .eq("artist_id", artistId)
    .neq("status", "awaiting_payment")
    .order("placed_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((o) => toOrder(o as Record<string, unknown>));
}
