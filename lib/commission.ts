/*
  Commission maths (pure helpers, safe in the browser). The rate itself comes
  from platform settings (lib/data/settings.ts) and is passed in.
*/

/** 0.05 → "5%" */
export function formatRate(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

/** Commission on a price in whole rupees (rounded to the nearest rupee). */
export function commissionOn(pricePKR: number, rate: number): number {
  return Math.round(pricePKR * rate);
}
