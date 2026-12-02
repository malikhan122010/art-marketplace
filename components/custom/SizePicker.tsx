"use client";

import { useEffect, useState } from "react";
import { Field } from "@/components/account/FormBits";
import { cn } from "@/lib/cn";

/*
  SIZE for a commission (D73). Width × height (+ depth for sculpture and
  crafts) with inches or centimetres, a few common sizes to tap, or "Not
  sure" so the artist suggests one. It hands the form one tidy line,
  e.g. "24 × 36 in" or "30 × 40 × 10 cm", stored as the request's size.
*/

const PRESETS = {
  in: [
    [8, 10],
    [12, 16],
    [18, 24],
    [24, 36],
  ],
  cm: [
    [20, 25],
    [30, 40],
    [45, 60],
    [60, 90],
  ],
} as const;

export const NOT_SURE = "Not sure: the artist will suggest a size";

const num = (v: string) => v.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 5);
const ok = (v: string) => Number(v) > 0 && Number(v) <= 999;

export function SizePicker({ onChange, error }: { onChange: (sizeText: string) => void; error?: string }) {
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [d, setD] = useState("");
  const [notSure, setNotSure] = useState(false);

  // one tidy line for the form (empty until width and height are both filled)
  useEffect(() => {
    if (notSure) return onChange(NOT_SURE);
    if (!ok(w) || !ok(h)) return onChange("");
    onChange(`${w} × ${h}${ok(d) ? ` × ${d}` : ""} ${unit}`);
  }, [w, h, d, unit, notSure, onChange]);

  const wrong = (v: string) => (v !== "" && !ok(v) ? "Between 1 and 999." : undefined);

  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-sm font-semibold">Size</legend>
      <p className="mt-1 text-sm text-ink/60">Width × height of the finished piece. Add depth for sculpture, carvings and crafts.</p>

      <div className={cn("mt-3 grid gap-4", notSure && "pointer-events-none opacity-50")} aria-disabled={notSure}>
        {/* unit */}
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Unit">
          {(["in", "cm"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              onClick={() => setUnit(u)}
              className={cn(
                "h-9 rounded-full px-4 text-sm font-semibold ring-1 transition-colors",
                unit === u ? "bg-ink text-paper ring-ink" : "ring-ink/20 hover:ring-ink/60",
              )}
            >
              {u === "in" ? "Inches" : "Centimetres"}
            </button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-ink/15 sm:block" aria-hidden />
          {/* common sizes */}
          {PRESETS[unit].map(([pw, ph]) => {
            const on = w === String(pw) && h === String(ph);
            return (
              <button
                key={`${pw}x${ph}`}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setW(String(pw));
                  setH(String(ph));
                }}
                className={cn(
                  "h-9 rounded-full px-3.5 text-sm tabular-nums ring-1 transition-colors",
                  on ? "bg-saffron/25 ring-ink/40" : "ring-ink/15 hover:ring-ink/50",
                )}
              >
                {pw} × {ph}
              </button>
            );
          })}
        </div>

        {/* exact numbers */}
        <div className="grid grid-cols-3 gap-3">
          <Field label={`Width (${unit})`} inputMode="decimal" value={w} onChange={(e) => setW(num(e.target.value))} error={wrong(w)} />
          <Field label={`Height (${unit})`} inputMode="decimal" value={h} onChange={(e) => setH(num(e.target.value))} error={wrong(h)} />
          <Field label={`Depth (${unit})`} placeholder="optional" inputMode="decimal" value={d} onChange={(e) => setD(num(e.target.value))} error={wrong(d)} />
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={notSure} onChange={(e) => setNotSure(e.target.checked)} className="size-4 accent-ink" />
        Not sure, let the artist suggest a size
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm text-madder">
          {error}
        </p>
      )}
    </fieldset>
  );
}
