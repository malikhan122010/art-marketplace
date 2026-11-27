"use client";

import { useRef, type ReactNode } from "react";

/*
  HoverTilt — with a mouse, the artwork tilts very slightly toward the
  pointer (max 3°) and a soft gallery light follows it across the MAT
  (behind the art, see styles/motion.css .tilt). Touch screens and
  reduced-motion visitors get the simple lift only.

  Only CSS variables change on pointer move, at most once per frame, so it
  stays smooth.
*/
export function HoverTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function set(x: number, y: number) {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--ry", `${(x * 6).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
    });
  }

  return (
    <div
      ref={ref}
      className="tilt"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => set(0, 0)}
    >
      {children}
    </div>
  );
}
