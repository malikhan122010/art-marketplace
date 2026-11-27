/*
  PLATFORM SETTINGS — values the admin will be able to change without code
  (BLUEPRINT D24). Until the database arrives (Stage 7) they live here; then
  this function reads the `platform_settings` table instead. Pages must get
  the commission rate from here, never type "5%" themselves.
*/

export interface PlatformSettings {
  /** Commission on each completed sale, as a fraction (0.05 = 5%). */
  commissionRate: number;
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  return { commissionRate: 0.05 };
}

/** 0.05 → "5%" */
export function formatRate(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

/** Commission on a price in whole rupees (rounded to the nearest rupee). */
export function commissionOn(pricePKR: number, rate: number): number {
  return Math.round(pricePKR * rate);
}
