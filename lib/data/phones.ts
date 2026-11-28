import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Mobile numbers this person has already confirmed with a code (Stage 12a). */
export async function getMyVerifiedPhones(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("verified_phones").select("phone");
  return (data ?? []).map((r) => r.phone as string);
}

/** Of those, the numbers that can't use Cash on Delivery (3 confirmed refusals, Stage 12b). */
export async function getMyCodBlockedPhones(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_cod_blocked_phones");
  return ((data as string[] | null) ?? []).map(String);
}
