"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/*
  SITE PAINT (every page, D66)
  Moving the mouse leaves soft, fading strokes of paint in the six studio
  colours, all over the website.

  Artwork stays clean: every frame, the paint is wiped away from wherever an
  artwork (its picture and mat) is on screen, so paint never sits on a piece.
  The canvas is see-through to clicks, blends gently ("multiply", like
  watercolour on paper) and the paint dries away in about two seconds.

  Light on purpose: computers with a mouse only (no phones/tablets), off for
  reduced motion, and the drawing loop stops as soon as the paint has faded.
  The homepage hero has its own paint layer behind its content (PaintTrail),
  so this one rests while the mouse is over the hero.
*/

const COLORS = ["#e9a23b", "#e4572e", "#ff4f8b", "#1e8c8a", "#34437e", "#b5532f"];

interface Dab {
  x: number;
  y: number;
  r: number;
  color: string;
}

/* the frame around a picture: its mat if it has one, otherwise the picture itself */
function artRects(): DOMRect[] {
  const out: DOMRect[] = [];
  const h = window.innerHeight;
  const w = window.innerWidth;
  document.querySelectorAll("main img, [role=dialog] img").forEach((img) => {
    const box = (img.closest("[class*='bg-mat-']") ?? img).getBoundingClientRect();
    if (box.width > 0 && box.bottom > 0 && box.top < h && box.right > 0 && box.left < w) out.push(box);
  });
  return out;
}

export function SitePaint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion()) return;
    if (!window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let queue: Dab[] = [];
    let last: { x: number; y: number } | null = null;
    let hue = 0;
    let raf = 0;
    let idleFrames = 0;

    const loop = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      // the paint dries away a little every frame
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.05)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      for (const d of queue) {
        const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        g.addColorStop(0, `${d.color}48`);
        g.addColorStop(0.55, `${d.color}22`);
        g.addColorStop(1, `${d.color}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // keep every artwork clean
      for (const r of artRects()) ctx.clearRect(r.left - 2, r.top - 2, r.width + 4, r.height + 4);

      idleFrames = queue.length ? 0 : idleFrames + 1;
      queue = [];
      if (idleFrames < 110) raf = requestAnimationFrame(loop);
      else {
        ctx.clearRect(0, 0, W, H);
        raf = 0;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      // the homepage hero paints behind its own content
      if ((e.target as Element | null)?.closest?.("[data-hero]")) {
        last = null;
        return;
      }
      const x = e.clientX;
      const y = e.clientY;
      const from = last ?? { x, y };
      const dist = Math.hypot(x - from.x, y - from.y);
      const steps = Math.min(12, Math.max(1, Math.round(dist / 14)));
      const radius = Math.max(30, Math.min(70, 30 + dist * 0.5));
      hue = (hue + 0.02) % COLORS.length;
      const color = COLORS[Math.floor(hue)];
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        queue.push({ x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t, r: radius, color });
      }
      last = { x, y };
      wake();
    };
    const onLeave = () => {
      last = null;
    };
    // scrolling moves the artworks under the paint: keep wiping them while it fades
    const onScroll = () => {
      last = null;
      if (raf) idleFrames = Math.min(idleFrames, 60);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-40 block size-full mix-blend-multiply"
    />
  );
}
