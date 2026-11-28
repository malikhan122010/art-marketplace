"use server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalisePkPhone } from "@/lib/validation/auth";

/*
  PHONE CODES (Stage 12a). The database makes and checks the codes and
  enforces the limits. In test mode it hands the code back so it can be shown
  on screen; in live mode (at launch) the SMS company sends it instead.
*/

export interface PhoneResult {
  ok?: boolean;
  verified?: boolean;
  testCode?: string;
  message?: string;
}

const KNOWN = ["PH001", "PH002", "PH003", "PH004", "22023", "28000"];

export async function requestPhoneCode(phone: string): Promise<PhoneResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const n = normalisePkPhone(String(phone ?? ""));
  if (!n) return { message: "Enter a Pakistani mobile number, e.g. 0300 1234567." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_phone_code", { p_phone: n });
  if (error) {
    return { message: KNOWN.includes(error.code) ? error.message : "We couldn't send a code just now. Please try again." };
  }
  const r = data as { status: string; mode?: string; test_code?: string };
  if (r.status === "already_verified") return { ok: true, verified: true };
  return { ok: true, ...(r.mode === "test" && r.test_code ? { testCode: r.test_code } : {}) };
}

export async function verifyPhoneCode(phone: string, code: string): Promise<PhoneResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const n = normalisePkPhone(String(phone ?? ""));
  if (!n) return { message: "Enter a Pakistani mobile number, e.g. 0300 1234567." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_phone_code", { p_phone: n, p_code: String(code ?? "").trim() });
  if (error) {
    return { message: KNOWN.includes(error.code) ? error.message : "We couldn't check the code just now. Please try again." };
  }
  if (data === "verified") return { ok: true, verified: true };
  if (data === "locked") return { message: "Too many wrong tries. Please ask for a new code." };
  return { message: "That code isn't right. Please check and try again." };
}
