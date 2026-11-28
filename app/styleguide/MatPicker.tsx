"use client";

import { useState } from "react";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import type { Artwork, MatTone } from "@/lib/types";
import { cn } from "@/lib/cn";

/* Interactive demo: try each artwork on each mat tone. */

const MATS: { tone: MatTone; label: string }[] = [
  { tone: "ivory", label: "Ivory" },
  { tone: "stone", label: "Stone" },
  { tone: "charcoal", label: "Charcoal" },
];

export function MatPicker({ artworks }: { artworks: Artwork[] }) {
  const [index, setIndex] = useState(0);
  const [mat, setMat] = useState<MatTone>(artworks[0].mat);
  const art = artworks[index];

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_minmax(0,1.1fr)] lg:gap-20">
      <div className="flex min-w-0 flex-col gap-8">
        <fieldset>
          <legend className="text-eyebrow mb-4 text-ink/55">Artwork</legend>
          <div className="flex flex-wrap gap-2">
            {artworks.map((a, i) => (
              <button
                key={a.id}
                onClick={() => {
                  setIndex(i);
                  setMat(a.mat);
                }}
                aria-pressed={i === index}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-300",
                  i === index
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/20 hover:border-ink/60",
                )}
              >
                {a.title}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-eyebrow mb-4 text-ink/55">Mat tone</legend>
          <div className="flex flex-wrap gap-3">
            {MATS.map((m) => (
              <button
                key={m.tone}
                onClick={() => setMat(m.tone)}
                aria-pressed={mat === m.tone}
                className={cn(
                  "flex items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 text-sm font-semibold transition-colors duration-300",
                  mat === m.tone
                    ? "border-ink"
                    : "border-ink/20 hover:border-ink/60",
                )}
              >
                <span
                  className={cn(
                    "size-7 rounded-full border border-ink/15",
                    m.tone === "ivory" && "bg-mat-ivory",
                    m.tone === "stone" && "bg-mat-stone",
                    m.tone === "charcoal" && "bg-mat-charcoal",
                  )}
                />
                {m.label}
                {art.mat === m.tone && (
                  <span className="text-ink/45 font-normal">· suggested</span>
                )}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="max-w-md text-[0.9375rem] leading-relaxed text-ink/65">
          Each artist (or our team) picks the mat that suits the piece. Light
          work usually sits best on ivory, high-contrast ink on stone, and warm
          wood or gold tones glow on charcoal.
        </p>
      </div>
      <ArtworkFrame
        image={art.image}
        mat={mat}
        stageRatio={1}
        sizes="(min-width: 1024px) 45vw, 92vw"
      />
    </div>
  );
}
