import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { offlineMode, sampleSettings } from "./offline";

/*
  PLATFORM SETTINGS — values the admin can change without code (BLUEPRINT D24).
  Stored in the `platform_settings` table (one row). Pages must get the
  commission rate from here, never type "5%" themselves (maths helpers live in
  lib/commission.ts).
  Cached and tagged "settings": when the admin saves a new rate (Stage 9) we
  refresh the tag and every page shows the new figure.
*/

export interface PlatformSettings {
  /** Commission on each completed sale, as a fraction (0.05 = 5%). */
  commissionRate: number;
  /** Most a buyer can pay in cash for one artist's part of an order (D43). */
  codMaxPKR: number;
  /** What a boost costs and how long it runs (D75). */
  boostPricePKR: number;
  boostDays: number;
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  if (offlineMode()) return sampleSettings;
  const { data, error } = await createPublicClient()
    .from("platform_settings")
    .select("commission_rate, cod_max_pkr, boost_price_pkr, boost_days")
    .eq("id", 1)
    .single();
  if (error)
    throw new Error(`Could not load platform settings: ${error.message}`);
  return {
    commissionRate: Number(data.commission_rate),
    codMaxPKR: Number(data.cod_max_pkr),
    boostPricePKR: Number(data.boost_price_pkr),
    boostDays: Number(data.boost_days),
  };
}
