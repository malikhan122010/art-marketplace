"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalisePkPhone } from "@/lib/validation/auth";

/*
  COMMISSION ACTIONS (Stage 10d). Every rule is checked again by the
  database functions; these only tidy the input and explain errors.
*/

export interface CommissionResult {
  ok?: boolean;
  message?: string;
}

const UUID = /^[0-9a-f-]{36}$/i;

function explain(error: { code?: string; message: string }) {
  return ["CM001", "22023", "P0002", "42501"].includes(error.code ?? "")
    ? error.message
    : "That didn't work just now. Please try again in a moment.";
}

const submitSchema = z.object({
  statementId: z.string().regex(UUID),
  method: z.enum(["easypaisa", "online_link", "bank", "other"]),
  reference: z.string().trim().min(4, "Please enter the transaction ID or reference.").max(80),
});

/** Artist: "I've paid" with the transaction reference. */
export async function submitCommission(input: unknown): Promise<CommissionResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("artist_submit_commission", {
    p_statement: parsed.data.statementId,
    p_method: parsed.data.method,
    p_reference: parsed.data.reference,
  });
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true };
}

const decideSchema = z.object({
  statementId: z.string().regex(UUID),
  decision: z.enum(["settled", "not_found", "waived", "extend"]),
  note: z.string().trim().max(300).default(""),
  newDue: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
});

/** Admin: settled / payment not found / waive / give more time. */
export async function decideCommission(input: unknown): Promise<CommissionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { message: "Admins only." };
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { message: "Please check the details." };
  const { statementId, decision, note, newDue } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_decide_commission", {
    p_statement: statementId,
    p_decision: decision,
    p_note: note || null,
    p_new_due: newDue || null,
  });
  if (error) return { message: explain(error) };
  updateTag("catalog"); // COD or shop status may have changed
  refresh();
  return { ok: true };
}

/** Admin: Cash on Delivery limit (D43). */
export async function updateCodLimit(input: unknown): Promise<CommissionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { message: "Admins only." };
  const n = Number(String(input ?? "").replace(/[^\d]/g, ""));
  if (!Number.isInteger(n) || n < 1000 || n > 500000)
    return { message: "Enter an amount between Rs 1,000 and Rs 500,000." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_cod_limit", { p_max: n });
  if (error) return { message: explain(error) };
  updateTag("settings");
  refresh();
  return { ok: true, message: "Saved." };
}

const detailsSchema = z.object({
  easypaisaNumber: z.string().trim().max(20).default(""),
  easypaisaName: z.string().trim().max(80).default(""),
  linkUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "The link must start with https://")
    .default(""),
  linkLabel: z.string().trim().max(60).default(""),
});

/** Admin: where artists send the commission (D50). */
export async function updatePaymentDetails(input: unknown): Promise<CommissionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { message: "Admins only." };
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const d = parsed.data;
  let number: string | null = null;
  if (d.easypaisaNumber) {
    number = normalisePkPhone(d.easypaisaNumber);
    if (!number) return { message: "Enter the Easypaisa number as a Pakistani mobile, e.g. 0345 1234567." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_payment_details", {
    p_easypaisa_number: number,
    p_easypaisa_name: d.easypaisaName || null,
    p_link_url: d.linkUrl || null,
    p_link_label: d.linkLabel || null,
  });
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true, message: "Saved." };
}
