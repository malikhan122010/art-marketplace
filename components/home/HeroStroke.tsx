"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { introSignal } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/motion";

/*
  A hand-painted saffron brushstroke that draws itself under
  "made by hand." in the hero, just after the opening reveals the page
  (or shortly after the page appears when there's no opening).
  Decorative only: sits under the words, never over artwork.
*/
export function HeroStroke() {
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    if (prefersReducedMotion()) {
      path.setAttribute("stroke-dashoffset", "0");
      return;
    }
    let drawn = false;
    const draw = (delay: number) => {
      if (drawn) return;
      drawn = true;
      gsap.to(path, { attr: { "stroke-dashoffset": 0 }, duration: 1.1, ease: "power2.inOut", delay });
    };
    const now = introSignal.get();
    if (now === "revealing") draw(0.1);
    else if (now === "skipped") draw(0.5);
    const unsubscribe = introSignal.subscribe((s) => {
      if (s === "revealing") draw(0.1);
      if (s === "skipped") draw(0.5);
    });
    // Safety: draw anyway after the longest possible opening
    const safety = window.setTimeout(() => draw(0), 3600);
    return () => {
      unsubscribe();
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute -bottom-[0.06em] left-[-6%] h-[0.3em] w-[112%] overflow-visible"
      viewBox="0 0 300 20"
      preserveAspectRatio="none"
    >
      <path
        ref={pathRef}
        d="M4 14 C 70 5, 150 3, 220 8 S 285 12, 296 7"
        pathLength={1}
        fill="none"
        stroke="var(--color-saffron)"
        strokeOpacity={0.85}
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray="1 2"
        strokeDashoffset={1.02}
      />
    </svg>
  );
}
