"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/*
  SITE PAINT (every page, D66)
  Moving the mouse leaves soft, fading strokes of paint in the six studio
  colours, all over the website.

  Artwork stays clean: every frame, the paint is wiped away from wherever an
  artwork is on screen (its mat or card, or else the exact shape of the art),
  so paint never sits on a piece and never leaves an empty box around one.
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

/*
  Wipe the paint off every artwork on screen.
  - A picture on a mat (or inside a [data-paint-frame] card): the whole frame.
  - A picture without one: only the art itself, in its exact shape. The art is
    "stamped" out of the paint, so a cut-out vase clears just the vase and a
    letterboxed sketch clears just the paper, never an empty box around them.
*/
/*
  Drawing an SVG picture is slow (the browser redraws the whole drawing each
  time), so each picture's shape is drawn once at its on-screen size and kept;
  every frame then only stamps that ready-made shape.
*/
const shapes = new Map<string, HTMLCanvasElement>();
function shapeOf(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement | null {
  // sizes rounded to 8px, so a picture that is still settling into place
  // reuses one shape (it is stretched to the exact box when stamped)
  const cw = Math.max(8, Math.round(w / 8) * 8);
  const ch = Math.max(8, Math.round(h / 8) * 8);
  const key = `${img.currentSrc || img.src}|${cw}x${ch}`;
  let c = shapes.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const g = c.getContext("2d");
    if (!g) return null;
    g.drawImage(img, 0, 0, cw, ch);
    if (shapes.size > 60) shapes.clear(); // pictures come and go: keep the store small
    shapes.set(key, c);
  }
  return c;
}

function clearArt(ctx: CanvasRenderingContext2D) {
  const h = window.innerHeight;
  const w = window.innerWidth;
  const onScreen = (b: DOMRect) => b.width > 0 && b.bottom > 0 && b.top < h && b.right > 0 && b.left < w;
  ctx.globalCompositeOperation = "destination-out";
  document.querySelectorAll<HTMLImageElement>("main img, [role=dialog] img").forEach((img) => {
    const frame = img.closest("[class*='bg-mat-'], [data-paint-frame]");
    if (frame) {
      const b = frame.getBoundingClientRect();
      if (onScreen(b)) ctx.clearRect(b.left - 2, b.top - 2, b.width + 4, b.height + 4);
      return;
    }
    const b = img.getBoundingClientRect();
    if (!onScreen(b)) return;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!img.complete || !nw || !nh) {
      ctx.clearRect(b.left - 2, b.top - 2, b.width + 4, b.height + 4);
      return;
    }
    // where object-contain actually draws the picture inside its box
    let { left: x, top: y, width: dw, height: dh } = b;
    if (img.classList.contains("object-contain")) {
      const s = Math.min(b.width / nw, b.height / nh);
      dw = nw * s;
      dh = nh * s;
      x = b.left + (b.width - dw) / 2;
      y = b.top + (b.height - dh) / 2;
    }
    try {
      const shape = shapeOf(img, dw + 2, dh + 2);
      if (shape) ctx.drawImage(shape, x - 1, y - 1, dw + 2, dh + 2);
      else ctx.clearRect(x - 2, y - 2, dw + 4, dh + 4);
    } catch {
      ctx.clearRect(x - 2, y - 2, dw + 4, dh + 4);
    }
  });
  ctx.globalCompositeOperation = "source-over";
}

export function SitePaint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion()) return;
    if (!window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // soft paint needs no sharp pixels: a lighter canvas is much cheaper to redraw
    const dpr = 1;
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
      clearArt(ctx);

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
