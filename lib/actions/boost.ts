"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/*
  BOOST ACTIONS (D75). The database functions check every rule again
  (own published piece, approved shop, admins only for decisions); these
  only tidy the input and explain errors in plain words.
*/

export interface BoostResult {
  ok?: boolean;
  message?: string;
}

const UUID = /^[0-9a-f-]{36}$/i;

function explain(error: { code?: string; message: string }) {
  return ["BO001", "BO002", "22023", "P0002", "42501"].includes(error.code ?? "")
    ? error.message
    : "That didn't work just now. Please try again in a moment.";
}

const requestSchema = z.object({
  artworkId: z.string().regex(UUID),
  reference: z.string().trim().min(4, "Please enter the Easypaisa transaction ID.").max(80),
});

/** Artist: "I've paid for a boost" with the Easypaisa transaction ID. */
export async function requestBoost(input: unknown): Promise<BoostResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("artist_request_boost", {
    p_artwork: parsed.data.artworkId,
    p_reference: parsed.data.reference,
  });
  if (error) return { message: explain(error) };
  refresh();
  return { ok: true };
}

const decideSchema = z.object({
  boostId: z.string().regex(UUID),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(300).default(""),
});

/** Admin: payment found → approve (the piece is promoted at once), or reject with a reason. */
export async function decideBoost(input: unknown): Promise<BoostResult> {
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { message: "Please check the details." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_decide_boost", {
    p_boost: parsed.data.boostId,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note || null,
  });
  if (error) return { message: explain(error) };
  updateTag("catalog"); // promoted pieces move to the front straight away
  refresh();
  return { ok: true };
}

const settingsSchema = z.object({
  price: z.coerce.number().int().min(100, "At least Rs 100.").max(100000, "At most Rs 100,000."),
  days: z.coerce.number().int().min(1, "At least 1 day.").max(90, "At most 90 days."),
});

/** Admin: what a boost costs and how long it runs. */
export async function updateBoostSettings(input: unknown): Promise<BoostResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_boost_settings", {
    p_price: parsed.data.price,
    p_days: parsed.data.days,
  });
  if (error) return { message: explain(error) };
  updateTag("settings");
  refresh();
  return { ok: true, message: "Saved. New boosts use this price and length." };
}
