import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/** Prices always use tabular numbers so digits line up neatly. */
export function PriceTag({ amount, className }: { amount: number; className?: string }) {
  return <span className={cn("font-sans font-semibold tabular-nums tracking-tight", className)}>{formatPKR(amount)}</span>;
}
