"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/* REFUSED COD PARCELS (Stage 12b): admin confirms / dismisses, or resets a number. */

export interface RefusalResult {
  ok?: boolean;
  message?: string;
}

const KNOWN = ["CD001", "22023", "P0002", "42501"];

async function admin(): Promise<boolean> {
  return (await getCurrentUser())?.role === "admin";
}

export async function reviewRefusal(id: string, confirm: boolean, note: string): Promise<RefusalResult> {
  if (!(await admin())) return { message: "Admins only." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { message: "Refusal not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_refusal", {
    p_refusal: id,
    p_confirm: !!confirm,
    p_note: String(note ?? "").slice(0, 400) || null,
  });
  if (error) return { message: KNOWN.includes(error.code) ? error.message : "That didn't work. Please try again." };
  refresh();
  return { ok: true };
}

export async function resetCodPhone(phone: string, note: string): Promise<RefusalResult> {
  if (!(await admin())) return { message: "Admins only." };
  if (!/^\+923\d{9}$/.test(String(phone))) return { message: "Unknown number." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reset_cod_phone", { p_phone: phone, p_note: String(note ?? "").slice(0, 400) });
  if (error) return { message: KNOWN.includes(error.code) ? error.message : "That didn't work. Please try again." };
  refresh();
  return { ok: true };
}
