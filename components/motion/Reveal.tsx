"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

/*
  Reveal — content softly rises into place the first time it scrolls into view,
  then stays still (it never re-animates or moves around artwork).

  Stagger — wrap several <StaggerItem> to make them enter one after another.

  Reduced motion: every element carries `data-reveal`. A CSS rule in
  globals.css cancels the movement for visitors who prefer reduced motion,
  leaving only a gentle fade. (Doing it in CSS keeps the server and browser
  output identical, which avoids React "hydration" warnings.)
*/

const EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const variants: Variants = {
    hidden: { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay } },
  };
  return (
    <motion.div
      data-reveal
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({
  children,
  gap = 0.12,
  className,
}: {
  children: ReactNode;
  gap?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

/** A child of <Stagger>. */
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      data-reveal
      className={className}
      variants={{
        hidden: { opacity: 0, y: 32 },
        show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}
