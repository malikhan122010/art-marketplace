"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";
import type { LabData } from "./types";

/*
  CONCEPT B · SIX WORLDS  ("Discover the makers. Collect their art. Become one.")
  Six tall paint-chip panels, one per creative world, each in that studio's
  colours holding a real piece on a neutral mat.

  Depth (computers): soft paint shapes float at three distances behind the
  words and drift with the mouse (near ones move more = a 3D feel); the
  panels stand in a gentle curve on a gallery floor, the row tilts slightly
  toward the mouse and a panel lifts forward on hover.
  Phones: the shapes drift slowly on their own and the panels stay flat
  (smooth on any phone). Reduced motion: everything stays still.
  All movement is transform / opacity; nothing ever sits over the artwork.
*/

const MATS = { ivory: "bg-mat-ivory", stone: "bg-mat-stone", charcoal: "bg-mat-charcoal" };

/* the paint shapes: studio colours, at three depths (1 = far, 3 = near) */
const SHAPES = [
  { color: "#e9a23b", size: 420, top: "-8%", left: "-6%", depth: 1, opacity: 0.28, float: 0 },
  { color: "#e4572e", size: 260, top: "14%", left: "78%", depth: 2, opacity: 0.22, float: 1 },
  { color: "#1e8c8a", size: 340, top: "48%", left: "-10%", depth: 2, opacity: 0.18, float: 2 },
  { color: "#ff4f8b", size: 200, top: "4%", left: "58%", depth: 3, opacity: 0.2, float: 1 },
  { color: "#34437e", size: 300, top: "40%", left: "86%", depth: 1, opacity: 0.16, float: 0 },
  { color: "#b5532f", size: 180, top: "30%", left: "22%", depth: 3, opacity: 0.14, float: 2 },
];
const DEPTH_PX = { 1: 14, 2: 30, 3: 52 } as const;

/* the gentle curve of the panel fan (computers): angle and how far forward each stands */
const FAN = [
  { ry: 16, z: -40 },
  { ry: 9, z: -10 },
  { ry: 3, z: 6 },
  { ry: -3, z: 6 },
  { ry: -9, z: -10 },
  { ry: -16, z: -40 },
];

export function ConceptWorlds({ data }: { data: LabData }) {
  const ref = useRef<HTMLElement>(null);

  // mouse position → CSS variables (--mx, --my from -1 to 1); no re-renders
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
    <section ref={ref} className="relative isolate overflow-hidden bg-paper" style={{ "--mx": 0, "--my": 0 } as CSSProperties}>
      {/* ---------- depth: floating paint shapes (behind everything) ---------- */}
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
              className={cn("hl-float size-full rounded-full", `hl-float-${sh.float}`)}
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
      </div>

      <div className="mx-auto flex max-w-[1400px] flex-col px-5 pt-10 pb-10 sm:px-8 lg:min-h-[min(86svh,880px)] lg:justify-center lg:py-10">
        <div className="order-1 mx-auto max-w-3xl text-center">
          <p className={cn("text-eyebrow text-ink/60", "hl-fadeUp")} style={{ "--delay": "80ms" } as CSSProperties}>
            {data.artistCount} verified artists · original &amp; handmade
          </p>
          <h2
            className={cn("text-display-lg lg:text-display-xl mt-4 text-balance", "hl-fadeUp")}
            style={{ "--delay": "160ms" } as CSSProperties}
          >
            Discover the makers. Collect their art. <em className="text-henna">Become one.</em>
          </h2>
        </div>

        {/* description + buttons: under the panels on phones, above them on computers */}
        <div className="order-3 mx-auto max-w-3xl text-center lg:order-2">
          <p
            className={cn("mx-auto mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink/75 lg:mt-4", "hl-fadeUp")}
            style={{ "--delay": "260ms" } as CSSProperties}
          >
            Original paintings, truck art, sculpture and handmade crafts from artists across Pakistan, and a place to sell
            your own.
          </p>
          <div className={cn("mt-6 flex flex-wrap justify-center gap-3", "hl-fadeUp")} style={{ "--delay": "360ms" } as CSSProperties}>
            <Button href="/explore" variant="primary" size="lg">
              Explore the gallery
            </Button>
            <Button href="/sell" variant="outline" size="lg">
              Sell your artwork
            </Button>
          </div>
        </div>

        {/* ---------- the six paint chips (a gentle 3D fan on computers) ---------- */}
        <div className="order-2 lg:order-3 lg:mt-10 lg:[perspective:1400px]">
          <ul
            className="-mx-5 mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0 lg:transition-transform lg:duration-700 lg:ease-out lg:[transform-style:preserve-3d] lg:[transform:rotateX(calc(var(--my)*-3deg))_rotateY(calc(var(--mx)*4deg))]"
          >
            {data.worlds.map((w, i) => {
              const fan = FAN[i] ?? { ry: 0, z: 0 };
              return (
                <li
                  key={w.slug}
                  className="group/chip w-[42vw] max-w-[180px] shrink-0 snap-start lg:w-auto lg:max-w-none lg:transition-transform lg:duration-500 lg:ease-gallery lg:[transform:rotateY(var(--ry))_translateZ(var(--tz))] lg:hover:[transform:rotateY(calc(var(--ry)*0.4))_translateZ(calc(var(--tz)+46px))]"
                  style={{ "--ry": `${fan.ry}deg`, "--tz": `${fan.z}px` } as CSSProperties}
                >
                  <div className="overflow-hidden rounded-[6px] shadow-[0_30px_50px_-30px_rgb(22_19_15/0.6)]">
                    <TransitionLink
                      href={`/category/${w.slug}`}
                      transition={{ label: w.name, variant: w.studio }}
                      data-studio={w.studio}
                      className={cn(
                        "group flex h-[230px] flex-col bg-studio-bg p-3 text-studio-ink sm:h-[260px] lg:h-[clamp(280px,40vh,400px)] lg:p-4",
                        "hl-rise",
                      )}
                      style={{ "--delay": `${420 + i * 90}ms` } as CSSProperties}
                    >
                      <p className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm opacity-70">{String(i + 1).padStart(2, "0")}</span>
                        <ArrowUpRight
                          size={16}
                          aria-hidden
                          className="opacity-60 transition-transform duration-500 ease-gallery group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </p>
                      {/* the piece, whole, on its mat */}
                      <div className="flex min-h-0 flex-1 items-center justify-center py-3">
                        <div
                          className={cn(
                            "flex max-h-full max-w-full items-center justify-center p-2 shadow-[0_18px_30px_-18px_rgb(0_0_0/0.55)] transition-transform duration-500 ease-gallery group-hover:-translate-y-1.5",
                            MATS[w.cover.mat],
                          )}
                          style={{ aspectRatio: `${w.cover.image.width} / ${w.cover.image.height}`, height: "100%" }}
                        >
                          <Image
                            src={w.cover.image.src}
                            alt={w.cover.image.alt}
                            width={w.cover.image.width}
                            height={w.cover.image.height}
                            sizes="(min-width: 1024px) 14vw, 45vw"
                            loading="eager"
                            className="block h-full w-full object-contain"
                          />
                        </div>
                      </div>
                      <p className="font-display text-lg leading-tight lg:text-xl">{w.name}</p>
                      <p className="mt-0.5 text-xs opacity-75">
                        {w.count} {w.count === 1 ? "work" : "works"}
                      </p>
                    </TransitionLink>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
