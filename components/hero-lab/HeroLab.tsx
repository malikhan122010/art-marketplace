"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import "@/styles/hero-lab.css";
import { ConceptWall } from "./ConceptWall";
import { ConceptWorlds } from "./ConceptWorlds";
import type { LabData } from "./types";

/*
  HERO LAB: the three hero concepts as real, working prototypes, side by
  side for comparison. Preview only: the live homepage is unchanged.
*/

const CONCEPTS = [
  {
    key: "a",
    name: "A · The Hanging Wall",
    note: "A salon-style wall of real pieces that hang into place on little wires; a soft gallery light drifts across the plaster.",
  },
  {
    key: "b",
    name: "B · Six Worlds",
    note: "Six paint-chip panels, one per creative world, each in its studio colours with a real piece. They rise in one after another.",
  },
] as const;

type View = "all" | "a" | "b";

export function HeroLab({ data }: { data: LabData }) {
  const [view, setView] = useState<View>("all");
  const [run, setRun] = useState(0); // bump to replay every animation

  const shown = CONCEPTS.filter((c) => view === "all" || view === c.key);

  return (
    <div>
      <h1 className="sr-only">Hero concepts preview</h1>
      {/* switcher */}
      <div className="sticky top-18 z-30 border-b border-ink/10 bg-ink text-paper">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-2 px-5 py-2.5 sm:px-8">
          <p className="mr-2 text-xs font-semibold tracking-wide text-paper/80 uppercase">Hero concepts · preview only</p>
          {(["all", "a", "b"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setView(v);
                setRun((n) => n + 1);
                window.scrollTo({ top: 0 });
              }}
              aria-pressed={view === v}
              className={cn(
                "h-8 rounded-full px-3.5 text-sm font-semibold transition-colors",
                view === v ? "bg-paper text-ink" : "text-paper/85 ring-1 ring-paper/30 hover:ring-paper/70",
              )}
            >
              {v === "all" ? "Both" : `Concept ${v.toUpperCase()}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRun((n) => n + 1)}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-saffron hover:text-paper"
          >
            <RotateCcw size={14} aria-hidden /> Replay animation
          </button>
        </div>
      </div>

      {shown.map((c) => (
        <div key={`${c.key}-${run}`} id={`concept-${c.key}`}>
          <div className="border-b border-ink/10 bg-paper px-5 py-3 sm:px-8">
            <div className="mx-auto max-w-[1400px]">
              <p className="text-sm">
                <span className="font-semibold">Concept {c.name}</span>
                <span className="text-ink/60"> · {c.note}</span>
              </p>
            </div>
          </div>
          {c.key === "a" && <ConceptWall data={data} />}
          {c.key === "b" && <ConceptWorlds data={data} />}
        </div>
      ))}
    </div>
  );
}
