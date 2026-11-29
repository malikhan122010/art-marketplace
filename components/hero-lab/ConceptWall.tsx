"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { LabArtwork, LabData } from "./types";

/*
  CONCEPT A · THE HANGING WALL
  A salon-style gallery wall of real pieces from the catalogue. Each piece
  hangs on a little wire and "settles" onto its nail as the page opens, while
  a soft gallery light drifts slowly across the plaster behind them.
  Artworks keep their true proportions on neutral mats; no text on the art.
*/

const MATS = { ivory: "bg-mat-ivory", stone: "bg-mat-stone", charcoal: "bg-mat-charcoal" };

// two rows of three; sizes are in "wall units" (--u) so the wall scales with the screen
const SLOTS = [
  [
    { maxH: 17, maxW: 19, drop: 2.5, tilt: -3 },
    { maxH: 13, maxW: 19, drop: 0, tilt: 2.5 },
    { maxH: 15, maxW: 17, drop: 4, tilt: -2 },
  ],
  [
    { maxH: 12.5, maxW: 17, drop: 0.5, tilt: 2 },
    { maxH: 15.5, maxW: 19, drop: 0, tilt: -2.5 },
    { maxH: 12, maxW: 16, drop: 2.5, tilt: 3 },
  ],
];

function fit(a: LabArtwork, maxH: number, maxW: number) {
  const ratio = a.image.width / a.image.height;
  const h = Math.min(maxH, maxW / ratio);
  return { h, w: h * ratio };
}

function HungPiece({
  a,
  h,
  w,
  index,
  tilt,
  label,
}: {
  a: LabArtwork;
  h: number;
  w: number;
  index: number;
  tilt: number;
  label: boolean;
}) {
  const delay = { "--delay": `${300 + index * 140}ms`, "--tilt": `${tilt}deg` } as CSSProperties;
  return (
    <TransitionLink
      href={`/artwork/${a.slug}`}
      transition={{ label: a.title, variant: "artwork" }}
      className="group relative block shrink-0"
      aria-label={`${a.title} by ${a.artist}`}
    >
      {/* the wire and nail it hangs from */}
      <svg
        aria-hidden
        className={cn("absolute left-0 w-full overflow-visible text-ink/55", "hl-wire")}
        style={{ ...delay, top: "calc(var(--u) * -2.4)", height: "calc(var(--u) * 2.4)" }}
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
      >
        <line x1="50" y1="2" x2="14" y2="24" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="50" y1="2" x2="86" y2="24" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="2" r="1.6" fill="currentColor" />
      </svg>
      <div className={"hl-hang"} style={delay}>
        <div
          className={cn(
            "transition-transform duration-500 ease-gallery group-hover:-translate-y-1",
            MATS[a.mat],
            "shadow-[0_1px_2px_rgb(30_20_10/0.12),0_22px_40px_-22px_rgb(30_20_10/0.55)]",
          )}
          style={{ padding: "calc(var(--u) * 0.9)" }}
        >
          <Image
            src={a.image.src}
            alt={a.image.alt}
            width={a.image.width}
            height={a.image.height}
            sizes="(min-width: 1024px) 18vw, 60vw"
            loading="eager"
            className="block object-contain"
            style={{ width: `calc(var(--u) * ${w.toFixed(2)})`, height: `calc(var(--u) * ${h.toFixed(2)})` }}
          />
        </div>
        {label && (
          <p className="mt-2 max-w-full truncate text-[0.75rem] text-ink/60" style={{ width: `calc(var(--u) * ${(w + 1.8).toFixed(2)})` }}>
            <span className="font-display italic text-ink/80">{a.title}</span> · {a.city}
          </p>
        )}
      </div>
    </TransitionLink>
  );
}

export function ConceptWall({ data }: { data: LabData }) {
  const pieces = data.wall.slice(0, 6);
  let i = 0;
  return (
    <section className="texture-paper relative overflow-hidden bg-paper-deep">
      {/* drifting gallery light, behind everything */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div
          className={cn("absolute -top-1/3 left-1/4 h-[130%] w-[70%]", "hl-spotlight")}
          style={{ background: "radial-gradient(50% 45% at 50% 30%, rgb(255 250 240 / 0.85), transparent 70%)" }}
        />
      </div>

      <div className="relative mx-auto grid max-w-[1400px] items-center gap-6 px-5 pt-4 pb-12 sm:px-8 lg:gap-10 lg:py-14 lg:min-h-[min(86svh,860px)] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-6 lg:py-16">
        {/* words */}
        <div className="max-w-xl">
          <p className={cn("text-eyebrow text-ink/60", "hl-fadeUp")} style={{ "--delay": "100ms" } as CSSProperties}>
            Original art · Handmade in Pakistan
          </p>
          <h2 className={cn("text-display-2xl mt-5 text-balance", "hl-fadeUp")} style={{ "--delay": "200ms" } as CSSProperties}>
            Art you&rsquo;ll only find <em className="text-henna">once.</em>
          </h2>
          <p className={cn("mt-6 max-w-md text-lg leading-relaxed text-ink/75", "hl-fadeUp")} style={{ "--delay": "320ms" } as CSSProperties}>
            Paintings, carvings, truck art and handmade pieces, each one made by hand and sold directly by a verified artist
            from across Pakistan.
          </p>
          <div className={cn("mt-8 flex flex-wrap gap-3", "hl-fadeUp")} style={{ "--delay": "440ms" } as CSSProperties}>
            <Button href="/explore" variant="accent" size="lg">
              Explore the gallery
            </Button>
            <Button href="/custom" variant="outline" size="lg">
              Commission an artist
            </Button>
          </div>
          <p className={cn("mt-8 text-sm text-ink/60", "hl-fadeUp")} style={{ "--delay": "560ms" } as CSSProperties}>
            {data.artistCount} verified artists · {data.artworkCount} original works · 6 creative worlds
          </p>
        </div>

        {/* the wall: desktop salon hang */}
        <div className="hidden lg:block" style={{ "--u": "min(0.95vw, 12.5px)" } as CSSProperties}>
          <div className="flex flex-col items-center" style={{ gap: "calc(var(--u) * 4.2)" }}>
            {SLOTS.map((row, r) => (
              <div key={r} className="flex items-start justify-center" style={{ gap: "calc(var(--u) * 3.2)" }}>
                {row.map((slot, c) => {
                  const a = pieces[r * 3 + c];
                  if (!a) return null;
                  const { h, w } = fit(a, slot.maxH, slot.maxW);
                  const index = i++;
                  return (
                    <div key={a.slug} style={{ marginTop: `calc(var(--u) * ${slot.drop})` }}>
                      <HungPiece a={a} h={h} w={w} index={index} tilt={slot.tilt} label />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* the wall on phones: a swipeable row of hung pieces */}
        <div className="-mx-5 -mb-2 overflow-x-auto pb-2 sm:-mx-8 order-first lg:hidden" style={{ "--u": "9.5px" } as CSSProperties}>
          <div className="flex w-max snap-x snap-mandatory items-start gap-7 px-5 pt-8 sm:px-8">
            {pieces.map((a, n) => {
              const { h, w } = fit(a, 22, 26);
              return (
                <div key={a.slug} className="snap-start">
                  <HungPiece a={a} h={h} w={w} index={n} tilt={n % 2 ? 2.5 : -2.5} label />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
