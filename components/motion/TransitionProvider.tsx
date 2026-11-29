"use client";

import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { createContext, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MOTION_TOOLS, prefersReducedMotion } from "@/lib/motion";
import { isStudio, studioTexture } from "@/lib/studios";
import { SweepMotif } from "./SweepMotif";

/*
  PAGE TRANSITIONS (docs/ANIMATION-PLAN.md §4)
  --------------------------------------------
  Clicking a <TransitionLink>:
    1. Two paint sheets sweep across, one just behind the other (≈0.65s):
       a colour wash, then a "surface" layer carrying the destination's name
       with a painted stroke drawing beneath it.
    2. The next page loads underneath.
    3. The sheets lift away (≈0.7s) while the new page fades in, rises and
       settles from 98.5% scale, so the two pages feel connected.

  Surfaces: a studio's own colours for category links (variant = studio key),
  an ivory gallery mat for artwork links (variant "artwork"), paper otherwise.

  Reduced motion → no sweep, the page simply changes. Ctrl/⌘-click, external
  links and same-page links behave normally.
*/

export interface TransitionOptions {
  /** Shown large in the middle of the sweep, e.g. "Paintings". */
  label?: string;
  /** "artwork", a studio key (e.g. "paintings"), or nothing for the default. */
  variant?: string;
}

interface TransitionContextValue {
  navigate: (href: string, options?: TransitionOptions) => void;
  /** Start loading a page early (on touch / mouse-down), before the click. */
  prefetch: (href: string) => void;
  /** True once the visitor has moved between pages inside the site. */
  hasNavigated: () => boolean;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function useTransitionNav() {
  return useContext(TransitionContext);
}

/* Timings (seconds). Phones get a shorter, lighter sweep (speed pass after
   launch prep): the next page starts loading at the click, so the sheets
   only need to cover the screen briefly. */
function timings() {
  const phone = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  return phone
    ? { lite: true, cover: 0.4, lag: 0.05, push: 0.42, hold: 100, lift: 0.42, enter: 0.45 }
    : { lite: false, cover: 0.5, lag: 0.08, push: 0.55, hold: 120, lift: 0.5, enter: 0.6 };
}

/* Easing curves for the browser's own animation engine (close to GSAP's power3). */
const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_IN = "cubic-bezier(0.55, 0, 1, 0.45)";

/* Stop any running animations on these elements (and drop their effects). */
function cancelAnims(...els: (Element | null)[]) {
  for (const el of els) el?.getAnimations().forEach((x) => x.cancel());
}

/* The leading colour sheet cycles through the paint washes. */
const WASHES = ["wash-hunza-dawn", "wash-multan-tile", "wash-henna-clay", "wash-pista-garden", "wash-truck-night"];

/* Ragged, brush-like left and right edges for the sheets (an SVG mask). */
function raggedEdgeMask(seed: number) {
  const steps = 24;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * 100;
    const l = 2 + 1.6 * Math.sin(i * 1.9 + seed) + 0.9 * Math.sin(i * 4.3 + seed);
    const r = 128 - 1.6 * Math.sin(i * 2.3 + 1 + seed) - 0.9 * Math.sin(i * 3.7 + seed);
    left.push(`${l.toFixed(2)} ${y.toFixed(2)}`);
    right.unshift(`${r.toFixed(2)} ${y.toFixed(2)}`);
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 130 100' preserveAspectRatio='none'><path fill='white' d='M${left.join(" L")} L${right.join(" L")} Z'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const maskStyle = (seed: number): React.CSSProperties => {
  const m = raggedEdgeMask(seed);
  return { maskImage: m, maskSize: "100% 100%", WebkitMaskImage: m, WebkitMaskSize: "100% 100%" };
};
const MASK_A = maskStyle(0);
const MASK_B = maskStyle(2.4);

/* Reports every finished navigation. Kept in its own Suspense boundary so
   reading the URL never holds up the rest of the page. */
function RouteListener({ onRoute }: { onRoute: (pathname: string) => void }) {
  const pathname = usePathname();
  useEffect(() => onRoute(pathname), [pathname, onRoute]);
  return null;
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const sheetARef = useRef<HTMLDivElement>(null);
  const sheetBRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);
  const busy = useRef(false);
  const navigated = useRef(false);
  const pending = useRef<{ pathname: string; resolve: () => void } | null>(null);
  const [washIndex, setWashIndex] = useState(0);
  const [options, setOptions] = useState<TransitionOptions>({});
  // Each click bumps runId; the sweep then starts in a layout effect, after
  // React has drawn this destination's motif onto the sheet.
  const [runId, setRunId] = useState(0);
  const [lite, setLite] = useState(false);
  const request = useRef<{ target: string; pathname: string } | null>(null);

  // The inline script in app/layout.tsx adds "js" before first paint; in
  // development React can reset <html> attributes, so re-apply it (no-op in production).
  useLayoutEffect(() => {
    document.documentElement.classList.add("js");
    if (MOTION_TOOLS) {
      try {
        if (sessionStorage.getItem("force-motion")) {
          document.documentElement.setAttribute("data-force-motion", "");
          // Test builds only: keep animations on real time even when the
          // browser draws very few frames (slow preview panes), so a
          // screenshot at 0.8s really shows the 0.8s moment.
          gsap.ticker.lagSmoothing(0);
        }
      } catch {}
    }
  }, []);

  const onRoute = useCallback((pathname: string) => {
    if (pending.current && pending.current.pathname === pathname) {
      pending.current.resolve();
      pending.current = null;
    }
  }, []);

  const navigate = useCallback(
    (href: string, opts?: TransitionOptions) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.assign(href);
        return;
      }
      const target = url.pathname + url.search + url.hash;
      const samePage = url.pathname === window.location.pathname;
      const a = sheetARef.current;
      const b = sheetBRef.current;

      if (samePage || prefersReducedMotion() || busy.current || !a || !b) {
        if (!samePage) navigated.current = true;
        router.push(target);
        return;
      }

      busy.current = true;
      navigated.current = true;
      router.prefetch(target); // load the next page while the sheet covers the screen
      request.current = { target, pathname: url.pathname };
      setOptions(opts ?? {});
      setLite(timings().lite);
      setWashIndex((i) => (i + 1) % WASHES.length);
      setRunId((n) => n + 1);
    },
    [router],
  );

  useLayoutEffect(() => {
    const req = request.current;
    const a = sheetARef.current;
    const b = sheetBRef.current;
    if (!runId || !req || !a || !b) return;
    request.current = null;

    const routeReady = new Promise<void>((resolve) => {
      pending.current = { pathname: req.pathname, resolve };
    });
    const safety = new Promise<void>((resolve) => setTimeout(resolve, 4000));
    const label = labelRef.current;
    const stroke = strokeRef.current;
    const t = timings();
    const ms = (sec: number) => Math.round(sec * 1000);

    /*
      The sheets and the page entrance use the browser's own animation engine
      (Web Animations), which slides them on the graphics chip. That keeps the
      sweep smooth even while the phone is busy building the next page.
      GSAP only draws the small strokes and studio motif, and only on
      computers (redrawing lines inside a moving sheet stutters on phones).
    */
    cancelAnims(a, b, label);
    a.style.visibility = "visible";
    b.style.visibility = "visible";

    // 1 · cover: colour wash first, the surface layer just behind it
    a.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], {
      duration: ms(t.cover),
      easing: EASE_IN_OUT,
      fill: "both",
    });
    b.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], {
      duration: ms(t.cover),
      delay: ms(t.lag),
      easing: EASE_IN_OUT,
      fill: "both",
    });
    label?.animate(
      [
        { opacity: 0, transform: "translateY(22px) scale(0.97)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 400, delay: ms(t.cover * 0.6), easing: EASE_OUT, fill: "both" },
    );

    const q = gsap.utils.selector(b);
    if (t.lite) {
      if (stroke) gsap.set(stroke, { attr: { "stroke-dashoffset": 0 } }); // shown drawn, not animated
    } else {
      const draws = q(".js-sweep-draw");
      const grows = q(".js-sweep-grow");
      const pops = q(".js-sweep-pop");
      const fades = q(".js-sweep-fade");
      gsap.killTweensOf(stroke);
      const tl = gsap
        .timeline()
        .set(stroke, { attr: { "stroke-dashoffset": 1.02 } })
        .to(stroke, { attr: { "stroke-dashoffset": 0 }, duration: 0.45, ease: "power2.inOut" }, t.cover * 0.7);
      if (draws.length) tl.to(draws, { attr: { "stroke-dashoffset": 0 }, duration: 0.55, ease: "power2.inOut", stagger: 0.04 }, 0.2);
      if (grows.length) tl.fromTo(grows, { scaleX: 0 }, { scaleX: 1, duration: 0.55, ease: "power3.out", stagger: 0.06 }, 0.22);
      if (pops.length) tl.fromTo(pops, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)", stagger: 0.05 }, 0.22);
      if (fades.length) tl.fromTo(fades, { opacity: 0, scaleY: 0.3 }, { opacity: 1, scaleY: 1, duration: 0.6, ease: "power3.out" }, 0.22);
    }

    // 2 · when covered: change page underneath
    const pushTimer = window.setTimeout(() => {
      router.push(req.target);
      const minHold = new Promise<void>((resolve) => setTimeout(resolve, t.hold));
      Promise.all([Promise.race([routeReady, safety]), minHold]).then(() => {
        const main = document.getElementById("main");
        // 3 · reveal: name fades, sheets lift, the new page eases in
        cancelAnims(label);
        label?.animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "translateY(-12px)" },
          ],
          { duration: 220, easing: EASE_IN, fill: "forwards" },
        );
        cancelAnims(a, b);
        const liftB = b.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], {
          duration: ms(t.lift),
          delay: 60,
          easing: EASE_IN_OUT,
          fill: "both",
        });
        const liftA = a.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], {
          duration: ms(t.lift),
          delay: 120,
          easing: EASE_IN_OUT,
          fill: "both",
        });
        // the new page fades up gently (opacity + small rise: cheap to draw)
        main?.animate(
          [
            { opacity: 0, transform: "translateY(16px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: ms(t.enter), delay: 120, easing: EASE_OUT, fill: "backwards" },
        );
        Promise.all([liftA.finished, liftB.finished])
          .catch(() => {})
          .then(() => {
            a.style.visibility = "hidden";
            b.style.visibility = "hidden";
            cancelAnims(a, b, label);
            busy.current = false;
          });
      });
    }, ms(t.push));

    return () => window.clearTimeout(pushTimer);
  }, [runId, router]);

  const prefetch = useCallback(
    (href: string) => {
      try {
        const url = new URL(href, window.location.href);
        if (url.origin === window.location.origin && url.pathname !== window.location.pathname) {
          router.prefetch(url.pathname + url.search);
        }
      } catch {}
    },
    [router],
  );

  const value = useMemo<TransitionContextValue>(
    () => ({ navigate, prefetch, hasNavigated: () => navigated.current }),
    [navigate, prefetch],
  );

  const variant = options.variant;
  const studio = isStudio(variant) ? variant : undefined;
  const isArtwork = variant === "artwork";
  const isExplore = variant === "explore";
  // Other pages: a colourful paint wash (a different one from the leading sheet)
  const surfaceWash = WASHES[(washIndex + 2) % WASHES.length];
  const darkSurface = !studio && !isArtwork && !isExplore && surfaceWash === "wash-truck-night";

  return (
    <TransitionContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <RouteListener onRoute={onRoute} />
      </Suspense>

      {/* Sheet A: the leading colour wash */}
      <div
        ref={sheetARef}
        aria-hidden
        className={cn("sweep-sheet texture-grain pointer-events-none invisible fixed inset-y-0 -left-[15vw] z-[70] w-[130vw]", WASHES[washIndex])}
        style={MASK_A}
      />

      {/* Sheet B: the surface carrying the destination's name */}
      <div
        ref={sheetBRef}
        aria-hidden
        data-studio={studio}
        className={cn(
          "sweep-sheet pointer-events-none invisible fixed inset-y-0 -left-[15vw] z-[71] grid w-[130vw] place-items-center",
          studio
            ? cn("bg-studio-bg text-studio-ink", studioTexture[studio])
            : isArtwork
              ? "bg-mat-ivory text-ink"
              : isExplore
                ? "explore-sheet texture-grain text-ink"
                : cn("texture-grain", surfaceWash, darkSurface ? "text-paper" : "text-ink"),
        )}
        style={MASK_B}
      >
        {(studio || isExplore) && !lite && <SweepMotif key={runId} studio={isExplore ? "explore" : studio!} />}
        <div ref={labelRef} className="relative flex flex-col items-center px-6 text-center opacity-0">
          {(studio || isArtwork || isExplore) && (
            <p className="text-eyebrow mb-5 opacity-60">{isArtwork ? "Artwork" : isExplore ? "All studios" : "Entering the studio"}</p>
          )}
          {options.label && (
            <p className={cn("text-display-xl max-w-4xl text-balance", isArtwork && "italic")}>{options.label}</p>
          )}
          <svg aria-hidden className="mt-5 h-4 w-40 overflow-visible" viewBox="0 0 200 20" preserveAspectRatio="none">
            <path
              ref={strokeRef}
              d="M4 12 C 50 4, 120 4, 196 10"
              pathLength={1}
              fill="none"
              stroke={studio ? "var(--studio-accent)" : "var(--color-saffron)"}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="1 2"
              strokeDashoffset={1.02}
            />
          </svg>
        </div>
      </div>
    </TransitionContext.Provider>
  );
}
