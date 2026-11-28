"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addressSchema } from "@/lib/validation/address";
import { fieldErrors } from "@/lib/validation/auth";

/*
  SAVED ADDRESSES (Stage 11a). Up to 10 per person, one default. The
  database rules make sure people can only change their own.
*/

export interface AddressResult {
  ok?: boolean;
  message?: string;
  errors?: Partial<Record<string, string>>;
}

const UUID = /^[0-9a-f-]{36}$/i;

async function clearDefault(supabase: Awaited<ReturnType<typeof createClient>>, except?: string) {
  let q = supabase.from("saved_addresses").update({ is_default: false }).eq("is_default", true);
  if (except) q = q.neq("id", except);
  await q;
}

export async function saveAddress(input: unknown): Promise<AddressResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the highlighted parts." };
  const { id, isDefault, ...fields } = parsed.data;
  const supabase = await createClient();

  // the first address is the default automatically
  const { count } = await supabase.from("saved_addresses").select("id", { count: "exact", head: true });
  const makeDefault = isDefault || !count;

  if (makeDefault) await clearDefault(supabase, id || undefined);
  const { error } = id
    ? await supabase.from("saved_addresses").update({ ...fields, is_default: makeDefault }).eq("id", id)
    : await supabase.from("saved_addresses").insert({ ...fields, is_default: makeDefault });
  if (error) {
    return {
      message: error.code === "AD001" ? error.message : "We couldn't save the address just now. Please try again.",
    };
  }
  refresh();
  return { ok: true };
}

export async function deleteAddress(id: string): Promise<AddressResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  if (!UUID.test(id)) return { message: "Address not found." };
  const supabase = await createClient();
  const { data: gone } = await supabase.from("saved_addresses").delete().eq("id", id).select("is_default").maybeSingle();
  if (gone?.is_default) {
    // pass the default on to the oldest remaining address
    const { data: next } = await supabase.from("saved_addresses").select("id").order("created_at").limit(1).maybeSingle();
    if (next) await supabase.from("saved_addresses").update({ is_default: true }).eq("id", next.id);
  }
  refresh();
  return { ok: true };
}

export async function makeDefaultAddress(id: string): Promise<AddressResult> {
  if (!(await getCurrentUser())) return { message: "Please log in again." };
  if (!UUID.test(id)) return { message: "Address not found." };
  const supabase = await createClient();
  await clearDefault(supabase, id);
  const { error } = await supabase.from("saved_addresses").update({ is_default: true }).eq("id", id);
  if (error) return { message: "That didn't work just now. Please try again." };
  refresh();
  return { ok: true };
}
