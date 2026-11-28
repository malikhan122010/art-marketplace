"use server";

import { refresh, updateTag } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation/auth";
import { checkoutSchema } from "@/lib/validation/order";
import { z } from "zod";

/*
  CHECKOUT (Stage 10b). Checks the address and choice here, then hands the
  bag to the database function place_order, which reads the real prices and
  stock itself and creates one order per artist. Stock changes, so the
  gallery is refreshed (pieces can show "Sold").
*/

export interface PlaceResult {
  ok?: boolean;
  checkoutId?: string;
  method?: "cod" | "online";
  message?: string;
  errors?: Partial<Record<string, string>>;
}

export async function placeOrder(input: unknown): Promise<PlaceResult> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please log in to place your order." };
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the highlighted parts." };
  const { method, items, save_address, address_label, ...address } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_order: { ...address, items },
    p_method: method,
  });
  if (error) {
    const known = ["OR001", "OR002", "OR003", "OR004", "OR005", "OR006", "OR007", "22023"];
    return {
      message: known.includes(error.code)
        ? error.message
        : "We couldn't place your order just now. Please try again in a moment.",
    };
  }
  updateTag("catalog"); // stock changed
  if (save_address) {
    // best effort: a full address book (10) or a duplicate never blocks the order
    const { count } = await supabase.from("saved_addresses").select("id", { count: "exact", head: true });
    await supabase.from("saved_addresses").insert({
      label: address_label || "Home",
      name: address.ship_name,
      phone: address.ship_phone,
      city: address.ship_city,
      address: address.ship_address,
      is_default: !count,
    });
  }
  return { ok: true, checkoutId: data as string, method };
}

/** The pretend online payment (D40): success or failure. */
export async function testPay(checkoutId: string, success: boolean): Promise<{ status: string; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please log in again." };
  if (!/^[0-9a-f-]{36}$/i.test(checkoutId)) return { status: "error", message: "Unknown payment." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("test_pay", { p_checkout: checkoutId, p_success: !!success });
  if (error) return { status: "error", message: "Payment couldn't be processed. Please try again." };
  if (data !== "paid") updateTag("catalog"); // stock went back
  return { status: String(data) };
}

/* ---------- Stage 10c: following an order through ---------- */

export interface OrderActionResult {
  ok?: boolean;
  message?: string;
}

const UUID = /^[0-9a-f-]{36}$/i;

function explain(error: { code?: string; message: string }): string {
  return ["OR010", "22023", "P0002"].includes(error.code ?? "")
    ? error.message
    : "That didn't work just now. Please try again in a moment.";
}

/** Buyer cancels before dispatch (D45). Stock goes back on sale. */
export async function cancelMyOrder(orderId: string, reason: string): Promise<OrderActionResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  if (!UUID.test(orderId)) return { message: "Order not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("buyer_cancel_order", {
    p_order: orderId,
    p_reason: String(reason ?? "").slice(0, 200),
  });
  if (error) return { message: explain(error) };
  updateTag("catalog");
  refresh();
  return { ok: true };
}

/** Buyer: "I received it" (D47). */
export async function confirmReceived(orderId: string): Promise<OrderActionResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  if (!UUID.test(orderId)) return { message: "Order not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("buyer_confirm_received", { p_order: orderId });
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true };
}

const artistActionSchema = z.object({
  orderId: z.string().regex(UUID),
  action: z.enum(["confirm", "decline", "dispatch", "deliver", "refused"]),
  courier: z.string().trim().max(60).default(""),
  tracking: z.string().trim().max(80).default(""),
  note: z.string().trim().max(300).default(""),
});

/** Artist: confirm, decline (with reason), dispatch (courier + tracking), delivered, refused COD. */
export async function artistOrderAction(input: unknown): Promise<OrderActionResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = artistActionSchema.safeParse(input);
  if (!parsed.success) return { message: "Please check the details and try again." };
  const { orderId, action, courier, tracking, note } = parsed.data;
  if (action === "dispatch" && (!courier || !tracking))
    return { message: "Please enter the courier and the tracking number." };
  if (action === "decline" && note.length < 5) return { message: "Please tell the buyer why (a short sentence)." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("artist_order_action", {
    p_order: orderId,
    p_action: action,
    p_courier: courier || null,
    p_tracking: tracking || null,
    p_note: note || null,
  });
  if (error) return { message: explain(error) };
  if (action === "decline" || action === "refused") updateTag("catalog");
  refresh();
  return { ok: true };
}
