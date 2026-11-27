"use client";

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useTransitionNav } from "@/components/motion/TransitionProvider";
import { blobPath } from "@/lib/blob";
import { introSignal } from "@/lib/intro";
import { MOTION_TOOLS, prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

/*
  HOMEPAGE OPENING — brush → splash → reveal (docs/ANIMATION-PLAN.md §1)

  A sheet of paper covers the hero. A saffron brushstroke paints across it,
  paint splashes bloom along the stroke, then the splashes open up like
  holes in the paper, revealing the hero underneath while its content
  arrives in order.

  When it plays:
  - Full (≈2.3s): first visit to the homepage in this browser session.
  - Short (≈0.7s): the homepage is reloaded later in the same session.
  - Not at all: arriving from another page of the site (the page sweep
    already played), reduced-motion visitors, or if the page is scrolled.

  It never blocks: the header stays usable; Skip, a click, Escape, any key
  or scrolling fast-forwards it. If scripts fail, CSS lifts it after 5s.
*/

const VIEW_W = 1600;
const VIEW_H = 1000;
const STROKE = "M -140 640 C 260 470 560 760 880 560 S 1400 380 1760 470";

/* Splashes sit along the brushstroke. Colours: rose, Multani, indigo, saffron, pista, henna. */
const SPLASHES = [
  { x: 210, y: 560, scale: 1.0, color: "#d4607a", seed: 3 },
  { x: 520, y: 650, scale: 1.3, color: "#1e8c8a", seed: 7 },
  { x: 800, y: 560, scale: 1.6, color: "#24306a", seed: 11 },
  { x: 1090, y: 470, scale: 1.2, color: "#e9a23b", seed: 5 },
  { x: 1370, y: 430, scale: 1.0, color: "#93b37c", seed: 9 },
  { x: 800, y: 300, scale: 0.85, color: "#b8612f", seed: 13 },
];

/* Little flicked droplets around each splash (fixed positions, no randomness).
   Rounded to 1 decimal so the server and browser produce identical numbers. */
const round1 = (n: number) => Math.round(n * 10) / 10;
const DROPLETS = SPLASHES.flatMap((s, i) =>
  [0, 1, 2].map((k) => {
    const angle = s.seed * 1.3 + k * 2.1;
    const dist = (130 + k * 38) * s.scale;
    return {
      key: `${i}-${k}`,
      cx: round1(s.x + Math.cos(angle) * dist),
      cy: round1(s.y + Math.sin(angle) * dist),
      r: round1((11 - k * 3) * s.scale),
      color: s.color,
    };
  }),
);

/* Bristle streaks that travel with the main stroke */
const BRISTLES = [
  { dy: -58, w: 9, color: "#f4c27a", o: 0.8 },
  { dy: -36, w: 14, color: "#d98a1f", o: 0.55 },
  { dy: -12, w: 8, color: "#fbe2b0", o: 0.6 },
  { dy: 14, w: 12, color: "#d98a1f", o: 0.5 },
  { dy: 38, w: 10, color: "#f4c27a", o: 0.75 },
  { dy: 60, w: 7, color: "#c97a12", o: 0.6 },
];

type Mode = "pending" | "full" | "short" | "done";
const SEEN_KEY = "intro-seen";

export function OpeningSequence() {
  const nav = useTransitionNav();
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const decided = useRef(false);

  // Decide which version to play — before the browser paints.
  // (Decided only once: React runs effects twice in development.)
  // Setting state here is intentional: these values (motion setting, session
  // storage, scroll position) only exist in the browser, and a layout effect
  // applies them before the first paint, the approach Next.js recommends.
  /* eslint-disable react-hooks/set-state-in-effect */
  useLayoutEffect(() => {
    if (decided.current) return;
    decided.current = true;
    const reduce = prefersReducedMotion();
    if (reduce || nav?.hasNavigated() || window.scrollY > 120) {
      introSignal.set("skipped");
      setMode("done");
      return;
    }
    introSignal.set("playing");
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* private browsing: just play the full version */
    }
    setMode(seen ? "short" : "full");
  }, [nav]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useGSAP(
    () => {
      if (mode !== "full" && mode !== "short") return;
      const root = rootRef.current!;
      const q = gsap.utils.selector(root);
      const hero = document.querySelector("[data-hero]");
      const heroItems = hero ? hero.querySelectorAll("[data-hero-item]") : [];
      const heroArt = hero ? hero.querySelectorAll("[data-hero-art]") : [];
      const full = mode === "full";

      const tl = gsap.timeline({ onComplete: () => setMode("done") });
      tlRef.current = tl;
      // Development only: lets us pause and inspect the opening frame by frame
      // Development only: inspect the opening frame by frame.
      // document.dispatchEvent(new CustomEvent("intro-seek", { detail: 0.6 }))
      let onSeek: ((e: Event) => void) | undefined;
      if (MOTION_TOOLS) {
        if (sessionStorage.getItem("intro-pause")) tl.pause();
        onSeek = (e) => {
          tl.pause().seek(Number((e as CustomEvent).detail), false); // false: run callbacks (e.g. finish)
          root.dataset.t = String(tl.time());
        };
        document.addEventListener("intro-seek", onSeek);
        root.dataset.ready = "1";
      }

      if (full) {
        // 1 · the brushstroke paints across
        // (animated as an attribute: GSAP would round a CSS pixel value to whole numbers)
        tl.to(q(".js-stroke"), { attr: { "stroke-dashoffset": 0 }, duration: 0.85, ease: "power2.inOut", stagger: 0.025 }, 0.15);
      }
      // 2 · splashes bloom along it
      const splashAt = full ? 0.6 : 0;
      tl.fromTo(
        q(".js-splash"),
        { scale: 0, opacity: 0, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, duration: full ? 0.55 : 0.3, ease: "back.out(1.6)", stagger: full ? 0.08 : 0.03 },
        splashAt,
      );
      tl.fromTo(
        q(".js-drop"),
        { scale: 0, opacity: 0, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(2)", stagger: 0.015 },
        splashAt + (full ? 0.15 : 0.05),
      );
      // 3 · the paper opens through the splashes
      const revealAt = full ? 1.25 : 0.15;
      tl.fromTo(
        q(".js-hole"),
        { scale: 0.02, opacity: 1, transformOrigin: "50% 50%" },
        // immediateRender: false → the holes don't exist until their turn
        { scale: 13, duration: full ? 1.0 : 0.55, ease: "power2.in", stagger: full ? 0.07 : 0.03, immediateRender: false },
        revealAt,
      );
      // tell the hero it can start its own details (brush underline, …)
      tl.call(() => introSignal.set("revealing"), [], revealAt + (full ? 0.45 : 0.2));
      // 4 · hero content arrives in order (full version only)
      if (full && heroItems.length) {
        tl.from(heroItems, { y: 34, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.13, clearProps: "all" }, 1.5);
        tl.from(heroArt, { y: 28, scale: 0.96, opacity: 0, duration: 1.25, ease: "power3.out", stagger: 0.16, clearProps: "all" }, 1.7);
      }

      // Anything the visitor does fast-forwards the opening
      const rush = () => tl.timeScale(5);
      const onKey = () => rush();
      window.addEventListener("keydown", onKey);
      window.addEventListener("wheel", rush, { passive: true });
      window.addEventListener("touchmove", rush, { passive: true });
      return () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("wheel", rush);
        window.removeEventListener("touchmove", rush);
        if (onSeek) document.removeEventListener("intro-seek", onSeek);
      };
    },
    { scope: rootRef, dependencies: [mode] },
  );

  if (mode === "done") return null;

  return (
    <div
      ref={rootRef}
      onClick={() => tlRef.current?.timeScale(5)}
      className="intro-overlay fixed inset-0 z-30"
    >
      <noscript>
        <style>{`.intro-overlay{display:none}`}</style>
      </noscript>
      <svg
        aria-hidden
        className="absolute inset-0 size-full"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          {/* rough, bristly edges for the brushstroke */}
          <filter id="intro-bristle" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.22" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="20" />
          </filter>
          {/* the reveal: wherever a black blob grows, the paper disappears */}
          <mask id="intro-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW_W} height={VIEW_H}>
            <rect width={VIEW_W} height={VIEW_H} fill="white" />
            {SPLASHES.map((s) => (
              <path
                key={s.seed}
                className="js-hole"
                d={blobPath(s.seed + 20, 100)}
                transform={`translate(${s.x} ${s.y})`}
                fill="black"
                style={{ opacity: 0 }}
              />
            ))}
          </mask>
        </defs>

        <g mask="url(#intro-mask)">
          <rect width={VIEW_W} height={VIEW_H} fill="var(--color-paper)" />
          <g filter="url(#intro-bristle)" fill="none" strokeLinecap="round">
            <path
              className="js-stroke"
              d={STROKE}
              pathLength={1}
              stroke="#e9a23b"
              strokeWidth={150}
              strokeDasharray="1 2"
              strokeDashoffset={mode === "short" ? 0 : 1.05}
              style={mode === "short" ? { opacity: 0 } : undefined}
            />
            {BRISTLES.map((b) => (
              <path
                key={b.dy}
                className="js-stroke"
                d={STROKE}
                transform={`translate(0 ${b.dy})`}
                pathLength={1}
                stroke={b.color}
                strokeOpacity={b.o}
                strokeWidth={b.w}
                strokeDasharray="1 2"
                strokeDashoffset={mode === "short" ? 0 : 1.05}
                style={mode === "short" ? { opacity: 0 } : undefined}
              />
            ))}
          </g>
          {SPLASHES.map((s) => (
            <path
              key={s.seed}
              className="js-splash"
              d={blobPath(s.seed, 90 * s.scale)}
              transform={`translate(${s.x} ${s.y})`}
              fill={s.color}
              style={{ opacity: 0 }}
            />
          ))}
          {DROPLETS.map((d) => (
            <circle key={d.key} className="js-drop" cx={d.cx} cy={d.cy} r={d.r} fill={d.color} style={{ opacity: 0 }} />
          ))}
        </g>
      </svg>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          tlRef.current?.timeScale(5);
        }}
        className="absolute right-5 bottom-5 rounded-full border border-ink/15 bg-paper/80 px-4 py-2 text-[0.8125rem] font-semibold text-ink/70 backdrop-blur-sm transition-colors hover:text-ink sm:right-8 sm:bottom-8"
      >
        Skip intro
      </button>
    </div>
  );
}
