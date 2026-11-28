import "server-only";
import { createClient } from "@/lib/supabase/server";

/* SAVED ADDRESSES (Stage 11a). The database rules only return the person's own. */

export interface SavedAddress {
  id: string;
  label: string;
  name: string;
  phone: string; // +923XXXXXXXXX
  city: string;
  address: string;
  isDefault: boolean;
}

export async function getMyAddresses(): Promise<SavedAddress[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_addresses")
    .select("id, label, name, phone, city, address, is_default, created_at")
    .order("is_default", { ascending: false })
    .order("created_at");
  return (data ?? []).map((a) => ({
    id: a.id,
    label: a.label,
    name: a.name,
    phone: a.phone,
    city: a.city,
    address: a.address,
    isDefault: a.is_default,
  }));
}
