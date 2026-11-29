"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { PaintTrail } from "./PaintTrail";

/*
  1 · HERO: the turning gallery of the six worlds (D63)

  "Discover the makers. Collect their art. Become one." in bold at the top.
  Beneath it, the six TYPES of art (Paintings, Sketches, Manga & Anime,
  Truck Art, Sculpture & Figures, Handmade Crafts) stand on a ring in 3D,
  each a panel in its studio colours. Scrolling turns the ring (the hero
  stays on screen while you scroll through it) and, as it turns, the piece
  shown in every panel softly changes to another piece of that type. Each
  panel opens its category. The line under the ring names the type in front.
  Pieces are always whole on a mat, and words sit below them, never on them.

  Smooth by design: only the ring moves (one transform, easing toward the
  scroll position); the piece changes are opacity fades. Phones get the same
  ring, smaller. Reduced motion: no pinning, the ring stands still.
  The opening sequence reveals data-hero-item / data-hero-art.
*/

export interface RingWorld {
  slug: string;
  name: string;
  studio: string;
  count: number;
  pieces: { mat: "ivory" | "stone" | "charcoal"; image: { src: string; width: number; height: number; alt: string } }[];
}

const MATS = { ivory: "bg-mat-ivory", stone: "bg-mat-stone", charcoal: "bg-mat-charcoal" };

const SHAPES = [
  { color: "#e9a23b", size: 420, top: "-8%", left: "-6%", opacity: 0.24, float: 0 },
  { color: "#e4572e", size: 260, top: "60%", left: "74%", opacity: 0.16, float: 1 },
  { color: "#1e8c8a", size: 340, top: "50%", left: "-10%", opacity: 0.15, float: 2 },
  { color: "#ff4f8b", size: 220, top: "4%", left: "66%", opacity: 0.15, float: 1 },
  { color: "#34437e", size: 300, top: "24%", left: "88%", opacity: 0.13, float: 0 },
];

/* how far the ring turns over the whole scroll (degrees): each type comes to the front once */
const TURN = 300;
/* how many different pieces each panel shows over the scroll */
const SCENES = 3;

export function HeroRing({ worlds }: { worlds: RingWorld[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const step = 360 / Math.max(worlds.length, 1);
  const [front, setFront] = useState(0);
  const [scene, setScene] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const ring = ringRef.current;
    if (!section || !ring) return;
    if (prefersReducedMotion()) {
      setStill(true); // eslint-disable-line react-hooks/set-state-in-effect -- read once on mount
      return;
    }
    let target = 0;
    let angle = 0;
    let raf = 0;
    let lastFront = -1;
    let lastScene = -1;

    const read = () => {
      const r = section.getBoundingClientRect();
      const travel = r.height - window.innerHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
      target = p * TURN;
    };
    const tick = () => {
      angle += (target - angle) * 0.12; // ease toward the scroll position
      if (Math.abs(target - angle) < 0.05) angle = target;
      ring.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(-6deg) rotateY(${(-angle).toFixed(2)}deg)`;
      const f = ((Math.round(angle / step) % worlds.length) + worlds.length) % worlds.length;
      if (f !== lastFront) {
        lastFront = f;
        setFront(f);
      }
      const s = Math.min(SCENES - 1, Math.floor((angle / TURN) * SCENES));
      if (s !== lastScene) {
        lastScene = s;
        setScene(s);
      }
      raf = angle === target ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      read();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    read();
    angle = target;
    tick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [worlds.length, step]);

  const now = worlds[front];

  return (
    <section
      ref={sectionRef}
      data-hero
      className={cn("relative isolate -mt-18 bg-paper", still ? "" : "h-[230svh] lg:h-[260svh]")}
    >
      {/* the part that stays on screen while the ring turns */}
      <div className="sticky top-0 flex h-svh min-h-[520px] flex-col overflow-clip pt-18">
        {/* paint, behind everything */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {SHAPES.map((sh, n) => (
            <div
              key={n}
              className={cn("paint-float absolute rounded-full", `paint-float-${sh.float}`)}
              style={{
                top: sh.top,
                left: sh.left,
                width: sh.size,
                height: sh.size,
                background: `radial-gradient(circle at 40% 40%, ${sh.color}, transparent 68%)`,
                opacity: sh.opacity,
              }}
            />
          ))}
          <PaintTrail />
        </div>

        {/* ---------- the words ---------- */}
        <div className="relative z-10 mx-auto max-w-3xl px-5 pt-5 text-center sm:px-8 lg:pt-4 [@media(min-width:1024px)_and_(max-height:820px)]:pt-2">
          <p data-hero-item className="text-eyebrow text-ink/60">
            Original &amp; handmade · from artists across Pakistan
          </p>
          <h1
            data-hero-item
            className="text-display-lg lg:text-display-xl mt-3 font-bold! tracking-[-0.035em] text-balance max-sm:text-[2.6rem]! max-sm:leading-[1.02]! lg:mt-4 [@media(min-width:1024px)_and_(max-height:820px)]:mt-2 [@media(min-width:1024px)_and_(max-height:820px)]:text-[clamp(2.4rem,1.2rem+2.6vw,3.6rem)]!"
          >
            Discover the makers. Collect their art. <em className="font-semibold text-henna">Become one.</em>
          </h1>
          <p data-hero-item className="mx-auto mt-3 hidden max-w-xl text-[1.0625rem] leading-relaxed text-ink/75 sm:block lg:[@media(max-height:800px)]:hidden">
            Original paintings, truck art, sculpture and handmade crafts from artists across Pakistan, and a place to sell
            your own.
          </p>
          <div data-hero-item className="mt-5 flex justify-center gap-2 sm:flex-wrap sm:gap-3">
            <Button href="/explore" variant="primary" size="lg" className="max-sm:h-11 max-sm:px-3.5 max-sm:text-sm">
              Explore the gallery
            </Button>
            <Button href="/sell" variant="outline" size="lg" className="max-sm:h-11 max-sm:px-3.5 max-sm:text-sm">
              Sell your artwork
            </Button>
          </div>
        </div>

        {/* ---------- the six types of art on a turning ring ---------- */}
        <div className="relative min-h-0 flex-1 [container-type:size] [perspective:900px] lg:[perspective:1500px]">
          <div
            ref={ringRef}
            className="absolute top-[calc(var(--card)*0.7+1.5rem)] sm:top-[calc(var(--card)*0.7+2.25rem)] lg:top-[calc(var(--card)*0.6+1.75rem)] left-1/2 [--card:clamp(64px,min(40vw,calc((100cqh-3.5rem)/1.4)),150px)] [--r:calc(var(--card)*1.45)] [transform-style:preserve-3d] sm:[--card:clamp(80px,min(31vw,calc((100cqh-5rem)/1.4)),240px)] sm:[--r:calc(var(--card)*1.5)] lg:[--card:clamp(80px,min(17vw,calc((100cqh-5rem)/1.2)),280px)] lg:[--r:calc(var(--card)*1.9)]"
            style={{ transform: "translateZ(calc(var(--r) * -1)) rotateX(-6deg)" }}
          >
            {worlds.map((w, i) => (
              <div
                key={w.slug}
                className="absolute top-0 left-0 w-(--card) [backface-visibility:hidden]"
                style={{ transform: `translate(-50%, -50%) rotateY(${i * step}deg) translateZ(var(--r))` }}
              >
                <div data-hero-art className="overflow-hidden rounded-[6px] shadow-[0_26px_44px_-26px_rgb(22_19_15/0.6)]">
                  <TransitionLink
                    href={`/category/${w.slug}`}
                    transition={{ label: w.name, variant: w.studio }}
                    data-studio={w.studio}
                    tabIndex={i === front ? 0 : -1}
                    className="group flex h-[calc(var(--card)*1.4)] flex-col lg:h-[calc(var(--card)*1.2)] bg-studio-bg p-3 text-studio-ink lg:p-4"
                  >
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-sm opacity-70 lg:text-base">{String(i + 1).padStart(2, "0")}</span>
                      <ArrowUpRight
                        size={15}
                        aria-hidden
                        className="opacity-60 transition-transform duration-500 ease-gallery group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </p>
                    {/* pieces of this type: one shows at a time, softly changing as you scroll */}
                    <div className="relative min-h-0 flex-1 py-2">
                      {w.pieces.map((pc, n) => (
                        <div
                          key={n}
                          aria-hidden={n !== scene % w.pieces.length}
                          className={cn(
                            "absolute inset-0 flex items-center justify-center py-2 transition-opacity duration-700 ease-out",
                            n === scene % w.pieces.length ? "opacity-100" : "opacity-0",
                          )}
                        >
                          <div
                            className={cn(
                              "flex max-h-full max-w-full items-center justify-center p-1.5 shadow-[0_14px_24px_-16px_rgb(0_0_0/0.55)] transition-transform duration-500 ease-gallery group-hover:-translate-y-1 sm:p-2",
                              MATS[pc.mat],
                            )}
                            style={{ aspectRatio: `${pc.image.width} / ${pc.image.height}`, height: "100%" }}
                          >
                            <Image
                              src={pc.image.src}
                              alt={n === scene % w.pieces.length ? pc.image.alt : ""}
                              width={pc.image.width}
                              height={pc.image.height}
                              sizes="(min-width: 1024px) 13vw, 36vw"
                              loading={n === 0 ? "eager" : "lazy"}
                              className="block h-full w-full object-contain"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="font-display text-[17px] leading-tight sm:text-xl lg:text-2xl">{w.name}</p>
                    <p className="mt-0.5 text-xs opacity-75 lg:text-sm">
                      {w.count} {w.count === 1 ? "work" : "works"}
                    </p>
                  </TransitionLink>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* the type in front, and a way into it */}
        <div className="relative z-10 flex flex-col items-center pb-4 sm:pb-6 lg:flex-row lg:justify-center lg:gap-4 lg:pb-5" aria-live="polite">
          {now && (
            <TransitionLink
              href={`/category/${now.slug}`}
              transition={{ label: now.name, variant: now.studio }}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-ink/80 hover:text-ink"
            >
              <span className="text-ink/60">Now showing</span>
              <span className="font-display text-lg">{now.name}</span>
              <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </TransitionLink>
          )}
          {!still && <p className="mt-1 hidden text-xs text-ink/60 sm:block lg:mt-0">Scroll to turn the gallery</p>}
        </div>
      </div>
    </section>
  );
}
