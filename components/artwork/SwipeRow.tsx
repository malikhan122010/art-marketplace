"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Artwork } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { ArtworkCard } from "./ArtworkCard";

/*
  SwipeRow: a row you swipe sideways to see more (homepage Featured,
  Trending and Recently added rows).
  Two pieces per view on phones and tablets, three large ones on computers
  (with arrow buttons). Pieces snap into place; each stays whole on its mat.
*/
export function SwipeRow({
  artworks,
  label,
  numbered = false,
  badge,
}: {
  artworks: Artwork[];
  label: string;
  /** show 01, 02, 03… above each piece (rank) */
  numbered?: boolean;
  /** a small label above each piece, e.g. "Just listed" */
  badge?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <ul
        ref={ref}
        aria-label={label}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:scroll-px-0 lg:gap-10 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {artworks.map((a, i) => (
          <li
            key={a.id}
            className="w-[calc((100%-1rem)/2)] shrink-0 snap-start max-lg:[&_.card-label]:flex-col max-lg:[&_.card-label]:gap-1.5 max-lg:[&_.card-label]:pt-3 max-lg:[&_.card-price]:pt-0 max-lg:[&_.card-price]:text-left max-lg:[&_.view-hint]:hidden max-lg:[&_h3]:text-base lg:w-[calc((100%-5rem)/3)]"
          >
            {numbered && (
              <p className="mb-4 font-display text-[1.75rem] leading-none text-ink/50">{String(i + 1).padStart(2, "0")}</p>
            )}
            {badge && (
              <div className="mb-4">
                <Badge tone="accent">{badge}</Badge>
              </div>
            )}
            <ArtworkCard artwork={a} />
          </li>
        ))}
      </ul>
      <div className="mt-2 hidden justify-end gap-2 lg:flex">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Previous pieces"
          className="grid size-11 place-items-center rounded-full ring-1 ring-ink/20 transition hover:bg-ink hover:text-paper"
        >
          <ChevronLeft size={18} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label="More pieces"
          className="grid size-11 place-items-center rounded-full ring-1 ring-ink/20 transition hover:bg-ink hover:text-paper"
        >
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>
      <p className="mt-1 text-xs text-ink/60 lg:hidden">Swipe for more →</p>
    </div>
  );
}
