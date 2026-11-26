import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  Badge — small "museum label" facts: Original, COD available, Custom orders.
  Deliberately quiet: hairline border, no loud fills.
*/

type Tone = "neutral" | "accent" | "success";

const tones: Record<Tone, string> = {
  neutral: "border-current/20 text-current/75",
  accent: "border-saffron/60 bg-saffron/12 text-ink",
  success: "border-multani/40 bg-multani/8 text-[#145f5d]",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[0.6875rem] font-semibold tracking-[0.04em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
