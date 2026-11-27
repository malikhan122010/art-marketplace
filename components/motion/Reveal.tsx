"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  SCROLL ENTRANCES
  ----------------
  <InView> watches when its box scrolls into view (using the browser's
  lightweight IntersectionObserver — no work on every scroll) and then sets
  `data-inview` on itself, once. All the actual movement is plain CSS in
  styles/motion.css, keyed on that attribute:

    .rv          → rises and fades in
    .rv-fade     → fades only
    .rv-left     → eases in from the left
    .rv-pop      → small scale pop
    .rv-stagger  → its children enter one after another

  Delays can be fine-tuned per element with style={{ "--d": "120ms" }}.

  Because the hidden "before" state only applies when scripts are running
  (the `js` class on <html>), content is never stuck invisible.

  <Reveal>, <Stagger> and <StaggerItem> are kept as simple shortcuts.
*/

export function InView({
  as: Tag = "div",
  children,
  className,
  threshold = 0.12,
  style,
  ...rest
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  threshold?: number;
  style?: React.CSSProperties;
} & Omit<React.HTMLAttributes<HTMLElement>, "children" | "className" | "style"> & { [data: `data-${string}`]: string | undefined }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-inview", "");
      return;
    }
    // Returning to a page you've already visited: Next.js shows its kept copy
    // and runs this effect again. Reset the "played" mark so the entrance
    // plays again every time the page is shown (one frame apart so the
    // browser notices the change and animates it).
    el.removeAttribute("data-inview");
    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      el.setAttribute("data-inview", "");
      io.disconnect();
      window.removeEventListener("scroll", check);
    };
    // Backup check so content can never stay hidden: if the element is on
    // screen when the visitor scrolls, show it (removed once shown).
    const check = () => {
      const r = el.getBoundingClientRect();
      // on screen, or already scrolled past: show it
      if (r.top < window.innerHeight * 0.92) show();
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) show();
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        io.observe(el);
        window.addEventListener("scroll", check, { passive: true });
        check();
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("scroll", check);
    };
  }, [threshold]);

  return (
    <Tag {...rest} ref={ref} data-reveal-scope="" className={className} style={style}>
      {children}
    </Tag>
  );
}

/** One block that rises into place. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <InView className={cn("rv", className)} style={{ "--d": `${Math.round(delay * 1000)}ms` } as React.CSSProperties}>
      {children}
    </InView>
  );
}

/** A group whose children (StaggerItem) enter one after another. */
export function Stagger({
  children,
  gap = 0.14,
  className,
}: {
  children: ReactNode;
  gap?: number;
  className?: string;
}) {
  return (
    <InView className={cn("rv-stagger", className)} style={{ "--gap": `${Math.round(gap * 1000)}ms` } as React.CSSProperties}>
      {children}
    </InView>
  );
}

/** A child of <Stagger>. The order sets its delay automatically. */
export function StaggerItem({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  /** e.g. { "--i": 2 } to choose this item's turn explicitly */
  style?: React.CSSProperties;
}) {
  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
}
