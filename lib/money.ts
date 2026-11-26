/*
  Money helpers. All prices are stored as whole rupees (integers),
  e.g. 10000 means Rs 10,000. Never store prices as decimals.
*/

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

/** 10000 → "Rs 10,000" */
export function formatPKR(amount: number): string {
  return `Rs ${pkr.format(Math.round(amount))}`;
}
