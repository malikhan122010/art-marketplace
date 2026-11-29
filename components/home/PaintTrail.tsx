"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/*
  PAINT TRAIL (homepage hero only)
  Moving the mouse lays soft strokes of paint in the six studio colours on a
  canvas BEHIND the hero's words and panels, so the paint flows around them
  and never covers artwork. The paint slowly fades away.

  Light on purpose: computers with a mouse only (no phones), off for reduced
  motion, and the drawing loop stops as soon as the paint has faded.
*/

const COLORS = ["#e9a23b", "#e4572e", "#ff4f8b", "#1e8c8a", "#34437e", "#b5532f"];

interface Dab {
  x: number;
  y: number;
  r: number;
  color: string;
}

export function PaintTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement?.parentElement; // the hero section
    if (!canvas || !host || prefersReducedMotion()) return;
    if (!window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      const r = host.getBoundingClientRect();
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      canvas.style.width = `${r.width}px`;
      canvas.style.height = `${r.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let queue: Dab[] = [];
    let last: { x: number; y: number } | null = null;
    let hue = 0; // walks slowly through the colours
    let raf = 0;
    let idleFrames = 0;

    const loop = () => {
      // fade what's there a little each frame (paint drying away)
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.035)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // lay the new paint
      ctx.globalCompositeOperation = "source-over";
      for (const d of queue) {
        const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        g.addColorStop(0, `${d.color}55`);
        g.addColorStop(0.55, `${d.color}2b`);
        g.addColorStop(1, `${d.color}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      idleFrames = queue.length ? 0 : idleFrames + 1;
      queue = [];
      // stop once the paint has had time to fade (~2.5 s without movement)
      if (idleFrames < 150) raf = requestAnimationFrame(loop);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const from = last ?? { x, y };
      const dist = Math.hypot(x - from.x, y - from.y);
      const steps = Math.min(12, Math.max(1, Math.round(dist / 14)));
      const radius = Math.max(38, Math.min(90, 38 + dist * 0.6));
      hue = (hue + 0.02) % COLORS.length;
      const color = COLORS[Math.floor(hue)];
      // fill the gap between mouse positions so the stroke is continuous
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        queue.push({ x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t, r: radius, color });
      }
      last = { x, y };
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      last = null;
    };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 block" />;
}
