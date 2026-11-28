"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/*
  Size input for artworks: width × height (and depth for objects), with an
  in / cm switch. It writes the finished text ("24 × 30 in", "30 × 20 × 12 cm")
  for the listing, so artists never have to type the × or a format.
*/

type Unit = "in" | "cm";

/** Reads an existing size like "24 × 30 in" back into its parts. */
export function parseSize(text: string): {
  w: string;
  h: string;
  d: string;
  unit: Unit;
} {
  const unit: Unit = /\bcm\b/i.test(text) ? "cm" : "in";
  const nums = (text.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 3);
  return { w: nums[0] ?? "", h: nums[1] ?? "", d: nums[2] ?? "", unit };
}

export function formatSize(
  w: string,
  h: string,
  d: string,
  unit: Unit,
): string {
  const parts = [w, h, d].map((x) => x.trim()).filter(Boolean);
  return parts.length ? `${parts.join(" × ")} ${unit}` : "";
}

const clean = (v: string) =>
  v
    .replace(",", ".")
    .replace(/[^\d.]/g, "")
    .replace(/(\..*)\./g, "$1")
    .slice(0, 6);

export function SizeInput({
  value,
  onChange,
  withDepth,
  error,
}: {
  value: string;
  onChange: (text: string) => void;
  /** show the depth box (sculpture, pottery, woodwork…) */
  withDepth: boolean;
  error?: string;
}) {
  const id = useId();
  const [s, setS] = useState(() => parseSize(value));

  // when the world changes between flat and 3D, add or drop the depth at once
  const skipFirst = useRef(true);
  useEffect(() => {
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }
    onChange(formatSize(s.w, s.h, withDepth ? s.d : "", s.unit));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [withDepth]);

  function update(patch: Partial<typeof s>) {
    const next = { ...s, ...patch };
    setS(next);
    onChange(formatSize(next.w, next.h, withDepth ? next.d : "", next.unit));
  }

  const box = (key: "w" | "h" | "d", label: string) => (
    <label className="grid gap-1.5">
      <span className="text-xs font-semibold tracking-[0.08em] text-ink/60 uppercase">
        {label}
      </span>
      <span
        className={cn(
          "flex h-14 items-center rounded-[0.5rem] border bg-transparent px-4 transition-colors focus-within:border-ink/70",
          error && !s[key] && key !== "d" ? "border-madder" : "border-ink/20",
        )}
      >
        <input
          id={`${id}-${key}`}
          inputMode="decimal"
          autoComplete="off"
          value={s[key]}
          onChange={(e) => update({ [key]: clean(e.target.value) })}
          placeholder={key === "d" ? "—" : "0"}
          aria-label={`${label} in ${s.unit === "in" ? "inches" : "centimetres"}`}
          className="w-full min-w-0 bg-transparent font-display text-2xl tabular-nums outline-none placeholder:text-ink/25"
        />
        <span className="ml-2 text-sm text-ink/60">{s.unit}</span>
      </span>
    </label>
  );

  const preview = formatSize(s.w, s.h, withDepth ? s.d : "", s.unit);

  return (
    <fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <legend className="text-sm font-semibold">Size</legend>
        <div
          role="radiogroup"
          aria-label="Unit"
          className="inline-flex rounded-full border border-ink/15 p-0.5"
        >
          {(["in", "cm"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={s.unit === u}
              onClick={() => update({ unit: u })}
              className={cn(
                "h-8 rounded-full px-3.5 text-sm font-semibold transition-colors",
                s.unit === u
                  ? "bg-ink text-paper"
                  : "text-ink/60 hover:text-ink",
              )}
            >
              {u === "in" ? "inches" : "cm"}
            </button>
          ))}
        </div>
      </div>

      <div
        className={cn(
          "mt-3 grid items-end gap-3",
          withDepth
            ? "grid-cols-[1fr_auto_1fr_auto_1fr]"
            : "grid-cols-[1fr_auto_1fr]",
        )}
      >
        {box("w", "Width")}
        <span aria-hidden className="pb-4 font-display text-xl text-ink/35">
          ×
        </span>
        {box("h", "Height")}
        {withDepth && (
          <>
            <span aria-hidden className="pb-4 font-display text-xl text-ink/35">
              ×
            </span>
            {box("d", "Depth")}
          </>
        )}
      </div>

      <p className={cn("mt-2 text-sm", error ? "text-madder" : "text-ink/60")}>
        {error ??
          (preview ? (
            <>
              Shown as <span className="font-semibold text-ink">{preview}</span>
            </>
          ) : (
            "Measure the piece itself, without the frame."
          ))}
      </p>
    </fieldset>
  );
}
