"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { PaintTrail } from "./PaintTrail";

/*
  1 · HERO: "Discover the makers. Collect their art. Become one." (D61, from
  hero concept B in /hero-lab)

  Six tall paint-chip panels, one per creative world, each in that studio's
  colours holding a real piece whole on a neutral mat; tapping one opens the
  category. Layout: words + both buttons on the left, the six worlds as a
  3 × 2 grid on the right (phones: words first, then the same 3 × 2 grid,
  all six visible without swiping). Depth on computers: soft paint shapes
  float at three distances and drift with the mouse, the grid tilts a little
  toward the mouse over a faint gallery floor, and moving the mouse leaves
  fading paint BEHIND everything (PaintTrail). Reduced motion: all still.

  The brush → splash → reveal opening (OpeningSequence) plays on top, then the
  parts marked data-hero-item / data-hero-art arrive in order.
*/

export interface HeroWorld {
  slug: string;
  name: string;
  studio: string;
  count: number;
  cover: { mat: "ivory" | "stone" | "charcoal"; image: { src: string; width: number; height: number; alt: string } };
}

const MATS = { ivory: "bg-mat-ivory", stone: "bg-mat-stone", charcoal: "bg-mat-charcoal" };

/* soft paint shapes in the studio colours, at three depths (1 far … 3 near) */
const SHAPES = [
  { color: "#e9a23b", size: 420, top: "-8%", left: "-6%", depth: 1, opacity: 0.28, float: 0 },
  { color: "#e4572e", size: 260, top: "16%", left: "78%", depth: 2, opacity: 0.22, float: 1 },
  { color: "#1e8c8a", size: 340, top: "48%", left: "-10%", depth: 2, opacity: 0.18, float: 2 },
  { color: "#ff4f8b", size: 200, top: "8%", left: "58%", depth: 3, opacity: 0.2, float: 1 },
  { color: "#34437e", size: 300, top: "40%", left: "86%", depth: 1, opacity: 0.16, float: 0 },
  { color: "#b5532f", size: 180, top: "30%", left: "22%", depth: 3, opacity: 0.14, float: 2 },
];
const DEPTH_PX = { 1: 14, 2: 30, 3: 52 } as const;

export function HeroWorlds({ worlds, artistCount }: { worlds: HeroWorld[]; artistCount: number }) {
  const ref = useRef<HTMLElement>(null);

  // mouse position → --mx / --my (-1…1), for the floating shapes and the panel tilt
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const my = ((e.clientY - r.top) / r.height) * 2 - 1;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", mx.toFixed(3));
        el.style.setProperty("--my", my.toFixed(3));
      });
    };
    const onLeave = () => {
      el.style.setProperty("--mx", "0");
      el.style.setProperty("--my", "0");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section
      ref={ref}
      data-hero
      className="relative isolate -mt-18 overflow-hidden bg-paper pt-18"
      style={{ "--mx": 0, "--my": 0 } as CSSProperties}
    >
      {/* ---------- depth layers, all BEHIND the content ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {SHAPES.map((sh, n) => (
          <div
            key={n}
            className="absolute transition-transform duration-[900ms] ease-out"
            style={{
              top: sh.top,
              left: sh.left,
              width: sh.size,
              height: sh.size,
              transform: `translate3d(calc(var(--mx) * ${-DEPTH_PX[sh.depth as 1 | 2 | 3]}px), calc(var(--my) * ${-DEPTH_PX[sh.depth as 1 | 2 | 3] * 0.6}px), 0)`,
            }}
          >
            <div
              className={cn("paint-float size-full rounded-full", `paint-float-${sh.float}`)}
              style={{ background: `radial-gradient(circle at 40% 40%, ${sh.color}, transparent 68%)`, opacity: sh.opacity }}
            />
          </div>
        ))}
        {/* a faint gallery floor in perspective under the panels (computers) */}
        <div className="absolute inset-x-0 bottom-0 hidden h-[42%] [perspective:700px] lg:block">
          <div
            className="absolute inset-x-[-20%] bottom-[-30%] h-[160%] origin-bottom opacity-70"
            style={{
              transform: "rotateX(72deg)",
              backgroundImage:
                "repeating-linear-gradient(90deg, rgb(22 19 15 / 0.07) 0 1px, transparent 1px 90px), repeating-linear-gradient(0deg, rgb(22 19 15 / 0.06) 0 1px, transparent 1px 90px)",
              maskImage: "linear-gradient(to top, black 10%, transparent 85%)",
              WebkitMaskImage: "linear-gradient(to top, black 10%, transparent 85%)",
            }}
          />
        </div>
        {/* paint that follows the mouse, flowing around the words and panels */}
        <PaintTrail />
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 pt-8 pb-12 sm:px-8 lg:min-h-[min(calc(100svh-4.5rem),880px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-14 lg:py-10">
        {/* ---------- left: the words, with both buttons beneath ---------- */}
        <div className="max-w-xl">
          <p data-hero-item className="text-eyebrow text-ink/60">
            {artistCount} verified artists · original &amp; handmade
          </p>
          <h1 data-hero-item className="text-display-lg lg:text-display-xl mt-4 text-balance">
            Discover the makers. Collect their art. <em className="text-henna">Become one.</em>
          </h1>
          <p data-hero-item className="mt-5 text-[1.0625rem] leading-relaxed text-ink/75">
            Original paintings, truck art, sculpture and handmade crafts from artists across Pakistan, and a place to sell
            your own.
          </p>
          <div data-hero-item className="mt-7 flex flex-wrap gap-3">
            <Button href="/explore" variant="primary" size="lg">
              Explore the gallery
            </Button>
            <Button href="/sell" variant="outline" size="lg">
              Sell your artwork
            </Button>
          </div>
        </div>

        {/* ---------- right: the six worlds, 3 across × 2 down (tilts a little toward the mouse on computers) ---------- */}
        <div className="lg:[perspective:1400px]">
          <ul className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4 lg:transition-transform lg:duration-700 lg:ease-out lg:[transform-style:preserve-3d] lg:[transform:rotateX(calc(var(--my)*-4deg))_rotateY(calc(var(--mx)*5deg))]">
            {worlds.map((w, i) => (
              <li
                key={w.slug}
                data-hero-art
                className="min-w-0 lg:transition-transform lg:duration-500 lg:ease-gallery lg:hover:[transform:translateZ(40px)]"
              >
                <div className="overflow-hidden rounded-[6px] shadow-[0_24px_40px_-26px_rgb(22_19_15/0.6)]">
                  <TransitionLink
                    href={`/category/${w.slug}`}
                    transition={{ label: w.name, variant: w.studio }}
                    data-studio={w.studio}
                    className="group flex h-[150px] flex-col bg-studio-bg p-2 text-studio-ink sm:h-[200px] sm:p-3 lg:h-[clamp(210px,31vh,290px)] lg:p-4"
                  >
                    <p className="flex items-baseline justify-between gap-1">
                      <span className="font-display text-[11px] opacity-70 sm:text-sm">{String(i + 1).padStart(2, "0")}</span>
                      <ArrowUpRight
                        size={14}
                        aria-hidden
                        className="opacity-60 transition-transform duration-500 ease-gallery group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </p>
                    {/* the piece, whole, on its mat */}
                    <div className="flex min-h-0 flex-1 items-center justify-center py-1.5 sm:py-3">
                      <div
                        className={cn(
                          "flex max-h-full max-w-full items-center justify-center p-1 shadow-[0_14px_24px_-16px_rgb(0_0_0/0.55)] transition-transform duration-500 ease-gallery group-hover:-translate-y-1 sm:p-2",
                          MATS[w.cover.mat],
                        )}
                        style={{ aspectRatio: `${w.cover.image.width} / ${w.cover.image.height}`, height: "100%" }}
                      >
                        <Image
                          src={w.cover.image.src}
                          alt={w.cover.image.alt}
                          width={w.cover.image.width}
                          height={w.cover.image.height}
                          sizes="(min-width: 1024px) 16vw, 30vw"
                          loading="eager"
                          fetchPriority={i < 3 ? "high" : undefined}
                          className="block h-full w-full object-contain"
                        />
                      </div>
                    </div>
                    <p className="font-display text-[13px] leading-tight sm:text-base lg:text-lg">{w.name}</p>
                    <p className="mt-0.5 hidden text-xs opacity-75 sm:block">
                      {w.count} {w.count === 1 ? "work" : "works"}
                    </p>
                  </TransitionLink>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
