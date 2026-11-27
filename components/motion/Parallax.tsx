"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/*
  Parallax — the content drifts a little slower or faster than the page as
  you scroll, adding gentle depth. Only `transform` moves; it follows the
  scrollbar (no animation runs while you're not scrolling) and is switched
  off for reduced-motion visitors.

  speed: how far it travels across the screen, as a % of its own height.
         Negative drifts up, positive drifts down. Keep it small (±4…12).
*/
export function Parallax({
  children,
  speed = -6,
  className,
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.fromTo(
        ref.current,
        { yPercent: -speed / 2 },
        {
          yPercent: speed / 2,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.8 },
        },
      );
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={cn("will-change-auto", className)}>
      {children}
    </div>
  );
}
