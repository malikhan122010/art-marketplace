"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Button } from "@/components/ui/Button";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { PaintTrail } from "./PaintTrail";

/*
  1 · HERO: the six worlds on a floating, turning ring (D68, replaces the
  scroll-turned 3D ring of D63)

  "Explore handmade art. Own something original." in bold at the top (D67),
  a huge pale "ART" behind, and the six TYPES of art floating on an invisible
  horizontal ring: one real piece per type, whole on its mat, with the type's
  name underneath. The front piece is the largest, straight and highest; the
  side pieces are smaller, lower and lean outwards; the back pieces sit lower
  still, tucked behind. The ring turns slowly by itself (one world every 4.2 s,
  front pieces travelling left → right). Visitors can drag or fling it with
  mouse or finger; a drag never opens a world. Clicking a world opens its
  category page. One screen tall: the page scrolls on normally.

  Smooth by design: one transform per piece per frame (translate/scale/rotate),
  nothing else moves; the loop only runs while the hero is on screen and the
  tab is visible. Keyboard focus brings the focused world to the front and
  pauses the turn. Reduced motion: no self-turning (dragging still works).
  The opening sequence reveals data-hero-item / data-hero-art (data-hero-art
  sits on an inner wrapper, so it never fights the ring's transform).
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

/* ring motion */
const SECONDS_PER_WORLD = 4.2; // one world comes to the front every 4.2 s
const TILT = 9; // degrees the side pieces lean outwards
const S0 = 0.97; // scale of the front piece
const PAUSE_MS = 2000; // a press or hover stops the ring this long, then it turns again
const DRAG_START = 6; // px of movement before a press counts as a drag
const MAX_FLING = 0.12; // rad per frame
const LABEL_H = 54; // px kept under each piece for its name

interface Geometry {
  w: number;
  h: number;
  /** box size of one piece */
  size: number;
  radius: number;
  cx: number;
  cy: number;
  drop: number;
}

function measure(w: number, h: number): Geometry {
  let size: number;
  let radius: number;
  if (w >= 1024) {
    size = Math.min(w * 0.25, h * 0.8, 380);
    radius = Math.min(w * 0.3, size * 1.7);
  } else if (w >= 640) {
    size = Math.min(w * 0.36, h * 0.78);
    radius = w * 0.36;
  } else {
    // phones: bigger ring, the side and back pieces run off the edges
    size = Math.min(w * 0.58, h * 0.76);
    radius = w * 0.5;
  }
  return { w, h, size, radius, cx: w / 2, cy: h * (w < 640 ? 0.5 : 0.46), drop: size * 0.2 };
}

/** fit an image inside a box without cropping */
function fit(img: { width: number; height: number }, boxW: number, boxH: number) {
  const r = img.width / img.height;
  const width = Math.min(boxW, boxH * r);
  return { width, height: width / r };
}

export function HeroRing({ worlds }: { worlds: RingWorld[] }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const geoRef = useRef<Geometry | null>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [front, setFront] = useState(0);
  const [dragging, setDragging] = useState(false);

  const n = Math.max(worlds.length, 1);
  const step = (Math.PI * 2) / n;

  /* everything the animation loop touches lives in one mutable object */
  const motion = useRef({
    base: 0,
    auto: 1, // 0 → 1: blends a fling back into the slow turn
    fling: 0,
    seek: null as number | null, // keyboard focus: turn this angle to the front
    reduced: false,
    pointer: null as null | { id: number; x: number; t: number; moved: number; v: number; drag: boolean },
    justDragged: false,
    front: 0,
    pauseUntil: 0, // a press or hover holds the ring still until this time (ms)
    hold: 1, // 1 = turning, eases to 0 while paused
  });

  /** place every piece for the current angle */
  const layout = useCallback(() => {
    const g = geoRef.current;
    if (!g) return;
    const m = motion.current;
    let best = -2;
    let bestI = 0;
    for (let i = 0; i < n; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;
      const theta = m.base + i * step;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const k = (1 + c) / 2; // 1 at the front, 0 at the back
      const x = g.cx + g.radius * s - g.size / 2;
      const y = g.cy + (1 - k) * g.drop - g.size / 2;
      const scale = S0 * (0.72 + 0.28 * k);
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${(TILT * s).toFixed(2)}deg)`;
      el.style.zIndex = String(Math.round(k * 100) + 1);
      el.style.setProperty("--k", k.toFixed(3)); // names fade out towards the back
      if (c > best) {
        best = c;
        bestI = i;
      }
    }
    if (bestI !== m.front) {
      m.front = bestI;
      setFront(bestI);
    }
  }, [n, step]);

  /* size the ring to its space (and again when the window changes) */
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const update = () => {
      const g = measure(area.clientWidth, area.clientHeight);
      geoRef.current = g;
      setGeo(g);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  /* re-place pieces after React has sized them */
  useLayoutEffect(() => {
    layout();
  }, [geo, layout]);

  /* the turning loop: runs only while the hero is on screen and the tab is visible */
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const m = motion.current;
    m.reduced = prefersReducedMotion();
    const omega = step / SECONDS_PER_WORLD;
    let raf = 0;
    let last = 0;
    let onScreen = true;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!m.pointer?.drag) {
        if (m.seek !== null) {
          m.base += (m.seek - m.base) * Math.min(1, dt * 9);
          if (Math.abs(m.seek - m.base) < 0.0005) m.base = m.seek;
        } else {
          if (Math.abs(m.fling) > 0.0005) {
            m.base += m.fling * dt * 60;
            m.fling *= Math.pow(0.92, dt * 60);
          } else m.fling = 0;
          m.auto = Math.min(1, m.auto + 0.8 * dt);
          // a press or hover stops the ring for PAUSE_MS, then it eases back into the turn
          m.hold += ((now < m.pauseUntil ? 0 : 1) - m.hold) * Math.min(1, dt * 6);
          if (!m.reduced) m.base += omega * dt * m.auto * m.hold;
        }
      }
      layout();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf && onScreen && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    io.observe(area);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    start();
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [layout, step]);

  /* ---------- drag and fling ---------- */
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const m = motion.current;
    m.pointer = { id: e.pointerId, x: e.clientX, t: performance.now(), moved: 0, v: 0, drag: false };
    m.justDragged = false;
    m.pauseUntil = performance.now() + PAUSE_MS;
  };
  useEffect(() => {
    const area = areaRef.current;
    const m = motion.current;
    const onMove = (e: PointerEvent) => {
      const p = m.pointer;
      const g = geoRef.current;
      if (!p || p.id !== e.pointerId || !g) return;
      const now = performance.now();
      const dx = e.clientX - p.x;
      const dTheta = dx / g.radius;
      const dtMs = Math.max(1, now - p.t);
      p.v = 0.6 * p.v + 0.4 * (dTheta * (16.7 / dtMs));
      p.x = e.clientX;
      p.t = now;
      p.moved += Math.abs(dx);
      if (!p.drag && p.moved > DRAG_START) {
        p.drag = true;
        m.seek = null;
        m.fling = 0;
        setDragging(true);
        try {
          area?.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already gone */
        }
      }
      if (p.drag) m.base += dTheta;
    };
    const onUp = (e: PointerEvent) => {
      const p = m.pointer;
      if (!p || p.id !== e.pointerId) return;
      if (p.drag) {
        m.fling = Math.max(-MAX_FLING, Math.min(MAX_FLING, p.v));
        m.auto = 0;
        m.justDragged = true; // swallow the click that follows a drag
        setDragging(false);
      }
      m.pointer = null;
      m.pauseUntil = performance.now() + PAUSE_MS; // rest 2 s after letting go, then turn again
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const onClickCapture = (e: React.MouseEvent) => {
    const m = motion.current;
    if (m.justDragged) {
      e.preventDefault();
      e.stopPropagation();
      m.justDragged = false;
    }
  };

  /* keyboard: bring the focused world to the front and hold it there */
  const focusWorld = (i: number) => {
    const m = motion.current;
    const target = -i * step;
    // nearest equivalent angle, so it turns the short way round
    m.seek = target + Math.round((m.base - target) / (Math.PI * 2)) * Math.PI * 2;
    m.fling = 0;
  };
  const blurWorld = () => {
    motion.current.seek = null;
    motion.current.auto = 0;
  };

  const artH = geo ? geo.size - LABEL_H : 0;

  return (
    <section data-hero className="relative isolate -mt-18 bg-paper">
      <div className="relative flex h-svh min-h-[560px] flex-col overflow-clip pt-18">
        {/* paint, behind everything */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {SHAPES.map((sh, idx) => (
            <div
              key={idx}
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
          <h1
            data-hero-item
            className="text-display-lg lg:text-display-xl mt-2 font-bold! tracking-[-0.035em] text-balance max-sm:text-[2.6rem]! max-sm:leading-[1.02]! [@media(min-width:1024px)_and_(max-height:820px)]:text-[clamp(2.4rem,1.2rem+2.6vw,3.6rem)]!"
          >
            Explore handmade art. <em className="font-semibold text-henna">Own something original.</em>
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

        {/* ---------- the six worlds on a floating ring ---------- */}
        <div
          ref={areaRef}
          onPointerDown={onPointerDown}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className={cn(
            "relative min-h-0 flex-1 touch-pan-y select-none",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
        >
          {/* the huge pale word behind the ring */}
          <p
            aria-hidden
            className="pointer-events-none absolute inset-x-0 text-center font-display leading-none font-bold tracking-[-0.02em] text-ink/[0.05] select-none"
            style={
              geo
                ? { top: geo.cy - geo.size * 0.62, fontSize: Math.min(geo.w * 0.34, geo.size * 1.05) }
                : { visibility: "hidden" }
            }
          >
            ART
          </p>

          {/* soft floor shadow under the front piece */}
          {geo && (
            <div
              aria-hidden
              className="pointer-events-none absolute rounded-full blur-[3px]"
              style={{
                left: geo.cx - geo.size * 0.75,
                top: geo.cy + geo.size * S0 * 0.5 - LABEL_H * S0 - 6,
                width: geo.size * 1.5,
                height: Math.max(18, geo.size * 0.09),
                background:
                  "radial-gradient(closest-side, rgb(120 96 86 / 0.16), rgb(120 96 86 / 0.07) 55%, transparent)",
              }}
            />
          )}

          {worlds.map((w, i) => {
            const piece = w.pieces[0];
            const box = geo && piece ? fit(piece.image, geo.size * 0.94, artH) : null;
            return (
              <div
                key={w.slug}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                className="pointer-events-none absolute top-0 left-0 origin-center will-change-transform"
                style={geo ? { width: geo.size, height: geo.size } : { visibility: "hidden" }}
              >
                <div data-hero-art className="pointer-events-none size-full">
                  <TransitionLink
                    href={`/category/${w.slug}`}
                    transition={{ label: w.name, variant: w.studio }}
                    draggable={false}
                    // only keyboard focus (Tab) turns a world to the front; a click or tap
                    // opens it right where it stands
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) focusWorld(i);
                    }}
                    onBlur={blurWorld}
                    aria-label={`${w.name}: ${w.count} ${w.count === 1 ? "work" : "works"}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") motion.current.pauseUntil = performance.now() + PAUSE_MS;
                    }}
                    // only the piece and its name take clicks: the empty corners of this
                    // square must never cover a neighbouring world
                    className="group pointer-events-none flex size-full flex-col items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                  >
                    {/* the piece, whole on its mat, standing on the floor */}
                    <div className="flex min-h-0 w-full flex-1 items-end justify-center">
                      {piece && box && (
                        <div
                          className={cn(
                            "pointer-events-auto p-[4%] shadow-[0_22px_34px_-22px_rgb(22_19_15/0.55)] transition-transform duration-500 ease-gallery group-hover:-translate-y-1.5",
                            MATS[piece.mat],
                          )}
                          style={{ width: box.width, height: box.height }}
                        >
                          <Image
                            src={piece.image.src}
                            alt=""
                            width={piece.image.width}
                            height={piece.image.height}
                            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 36vw, 58vw"
                            loading={i < 2 || i === n - 1 ? "eager" : "lazy"}
                            draggable={false}
                            className="block size-full object-contain"
                          />
                        </div>
                      )}
                    </div>
                    <p
                      className="flex shrink-0 flex-col items-center justify-end text-center"
                      style={{ height: LABEL_H, opacity: "clamp(0, calc((var(--k, 1) - 0.5) * 2.5), 1)" }}
                    >
                      <span className="pointer-events-auto font-display text-lg leading-tight text-ink sm:text-xl">{w.name}</span>
                      <span className="text-xs text-ink/60">
                        {w.count} {w.count === 1 ? "work" : "works"}
                      </span>
                    </p>
                  </TransitionLink>
                </div>
              </div>
            );
          })}
        </div>

        {/* which world is in front (decorative), and how to use the ring */}
        <div className="relative z-10 flex flex-col items-center gap-2 pb-5 sm:pb-6">
          <div aria-hidden className="flex gap-3">
            {worlds.map((w, i) => (
              <span
                key={w.slug}
                className={cn(
                  "size-2 rounded-full transition-colors duration-500",
                  i === front ? "bg-ink" : "bg-ink/20",
                )}
              />
            ))}
          </div>
          <p className="text-xs text-ink/60">Drag to turn · tap a world to enter</p>
        </div>
      </div>
    </section>
  );
}
