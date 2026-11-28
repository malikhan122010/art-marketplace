"use client";

import { ShoppingBag } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { useBagCount } from "@/lib/bag";

/* The bag icon in the header, with a small saffron count (Stage 10a). */
export function BagLink() {
  const count = useBagCount();
  return (
    <TransitionLink
      href="/bag"
      aria-label={
        count
          ? `Shopping bag, ${count} ${count === 1 ? "piece" : "pieces"}`
          : "Shopping bag"
      }
      className="icon-lift relative grid size-10 place-items-center rounded-full text-current/80 transition-colors duration-300 hover:bg-ink/[0.06] hover:text-current"
    >
      <ShoppingBag size={19} strokeWidth={1.6} />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 grid min-w-[1.125rem] place-items-center rounded-full bg-saffron px-1 text-[0.625rem] leading-[1.125rem] font-bold text-ink"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </TransitionLink>
  );
}
