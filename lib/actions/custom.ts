"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation/auth";
import { customBriefSchema, customQuoteSchema, customShipSchema } from "@/lib/validation/custom";

/*
  CUSTOM REQUEST ACTIONS (Stage 11c). Each one tidies the input and calls a
  database function that checks who may do what, and when.
*/

export interface CustomResult {
  ok?: boolean;
  id?: string;
  status?: string;
  message?: string;
  errors?: Partial<Record<string, string>>;
}

const UUID = /^[0-9a-f-]{36}$/i;
const KNOWN = ["CR001", "CR002", "CR003", "CR010", "CR011", "OR004", "OR005", "OR006", "OR007", "22023", "P0002", "28000"];

function explain(error: { code?: string; message: string }) {
  return KNOWN.includes(error.code ?? "") ? error.message : "That didn't work just now. Please try again in a moment.";
}

async function call(fn: string, args: Record<string, unknown>): Promise<CustomResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true, status: typeof data === "string" ? data : undefined };
}

export async function createCustomRequest(input: unknown): Promise<CustomResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = customBriefSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the highlighted parts." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_custom_request", { p: parsed.data });
  if (error) return { message: explain(error) };
  return { ok: true, id: data as string };
}

export async function quoteCustom(input: unknown): Promise<CustomResult> {
  const parsed = customQuoteSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the highlighted parts." };
  const q = parsed.data;
  return call("artist_quote_custom", {
    p_request: q.requestId,
    p_price: q.price,
    p_deposit_pct: q.depositPct,
    p_shipping: q.shipping,
    p_days: q.days,
    p_note: q.note || null,
  });
}

export async function declineCustom(requestId: string, reason: string): Promise<CustomResult> {
  if (!UUID.test(requestId)) return { message: "Request not found." };
  return call("artist_decline_custom", { p_request: requestId, p_reason: String(reason ?? "").slice(0, 400) });
}

export async function payCustomDeposit(requestId: string, success: boolean): Promise<CustomResult> {
  if (!UUID.test(requestId)) return { message: "Request not found." };
  return call("test_pay_custom_deposit", { p_request: requestId, p_success: !!success });
}

export async function progressCustom(requestId: string, action: "start" | "ready", note: string, photo: string): Promise<CustomResult> {
  if (!UUID.test(requestId) || !["start", "ready"].includes(action)) return { message: "Request not found." };
  return call("artist_custom_progress", {
    p_request: requestId,
    p_action: action,
    p_note: String(note ?? "").slice(0, 1000) || null,
    p_photo: photo || null,
  });
}

export async function postCustomMessage(requestId: string, body: string, photo: string): Promise<CustomResult> {
  if (!UUID.test(requestId)) return { message: "Request not found." };
  return call("post_custom_message", {
    p_request: requestId,
    p_body: String(body ?? "").slice(0, 1000) || null,
    p_photo: photo || null,
  });
}

export async function cancelCustom(requestId: string, reason: string): Promise<CustomResult> {
  if (!UUID.test(requestId)) return { message: "Request not found." };
  return call("cancel_custom_request", { p_request: requestId, p_reason: String(reason ?? "").slice(0, 400) || null });
}

/** Buyer pays the rest: creates a normal order and returns its checkout (for the payment / confirmation page). */
export async function placeCustomOrder(input: unknown): Promise<CustomResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = customShipSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the highlighted parts." };
  const { requestId, method, ...ship } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("custom_place_order", { p_request: requestId, p_method: method, p_ship: ship });
  if (error) return { message: explain(error) };
  return { ok: true, id: data as string };
}
