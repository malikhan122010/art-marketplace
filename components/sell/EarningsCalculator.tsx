"use client";

import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { commissionOn, formatRate } from "@/lib/data/settings";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  Earnings calculator (D26): type a price, see the commission and what the
  artist receives. The rate comes from platform settings (D24). Shipping is
  separate and always goes to the artist, so it isn't part of the sum.
*/

const PRESETS = [5000, 10000, 25000, 75000];
const MAX = 10_000_000;
const STEP = 1000;

export function EarningsCalculator({ rate }: { rate: number }) {
  const [price, setPrice] = useState(10000);
  const id = useId();
  const commission = commissionOn(price, rate);
  const earn = price - commission;
  const earnShare = price > 0 ? (earn / price) * 100 : 100;

  const set = (n: number) =>
    setPrice(Math.max(0, Math.min(MAX, Math.round(n))));

  return (
    <div className="rounded-[0.75rem] bg-paper p-6 shadow-[0_30px_60px_-40px_rgb(22_19_15/0.5)] ring-1 ring-ink/8 sm:p-8">
      <label htmlFor={id} className="text-eyebrow text-ink-soft">
        If your piece sells for
      </label>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => set(price - STEP)}
          aria-label="Lower the price by Rs 1,000"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-ink/60"
        >
          <Minus size={18} />
        </button>
        <div className="relative min-w-0 flex-1">
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-display text-2xl text-ink/45"
          >
            Rs
          </span>
          <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            value={price ? price.toLocaleString("en-PK") : ""}
            placeholder="0"
            onChange={(e) =>
              set(Number(e.target.value.replace(/[^\d]/g, "")) || 0)
            }
            className="h-14 w-full rounded-full border border-ink/15 bg-transparent pr-5 pl-14 font-display text-[1.75rem] tabular-nums outline-none transition-colors focus:border-ink/70"
          />
        </div>
        <button
          type="button"
          onClick={() => set(price + STEP)}
          aria-label="Raise the price by Rs 1,000"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors hover:border-ink/60"
        >
          <Plus size={18} />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => set(p)}
            aria-pressed={price === p}
            className={cn(
              "h-8 rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors",
              price === p
                ? "bg-ink text-paper"
                : "bg-ink/[0.06] hover:bg-ink/[0.1]",
            )}
          >
            {formatPKR(p)}
          </button>
        ))}
      </div>

      {/* the split, as a bar and as numbers */}
      <div
        aria-hidden
        className="mt-8 flex h-3 overflow-hidden rounded-full bg-ink/[0.06]"
      >
        <span
          className="h-full bg-pista transition-[width] duration-500 ease-gallery"
          style={{ width: `${earnShare}%` }}
        />
        <span className="h-full flex-1 bg-saffron" />
      </div>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2" aria-live="polite">
        <div>
          <dt className="text-sm text-ink-soft">You receive</dt>
          <dd className="mt-1 font-display text-[2.25rem] leading-none tabular-nums">
            {formatPKR(earn)}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">
            Our commission ({formatRate(rate)})
          </dt>
          <dd className="mt-1 font-display text-[2.25rem] leading-none text-ink/60 tabular-nums">
            {formatPKR(commission)}
          </dd>
        </div>
      </dl>
      <p className="mt-6 border-t border-ink/10 pt-4 text-sm text-ink-soft">
        Shipping is charged separately and goes to you. No joining, monthly or
        listing fees.
      </p>
    </div>
  );
}
