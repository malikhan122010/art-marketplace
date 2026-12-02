"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Eye, Sofa as SofaIcon, Sparkles } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PromotedTag } from "@/components/artwork/PromotedTag";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { cn } from "@/lib/cn";
import { hasTaste, noteTaste, readTaste, resetTaste, sortByTaste, type Taste } from "@/lib/taste";
import { categoryNav } from "@/lib/navigation";
import { formatPKR } from "@/lib/money";
import { prefersReducedMotion } from "@/lib/motion";
import { formatInches, type RealSize } from "@/lib/wall";

/*
  SEE IT ON YOUR WALL (D71: this room IS the Explore page and every category
  page; /wall-lab sends visitors to /explore)

  A soft, sunlit room. The chosen artwork hangs in the middle of a painted
  wall, drawn to its REAL size against a 7 ft sofa (sculpture stands on a
  4 ft console), with its name and price beneath it. The other pieces in the
  category float either side as frosted-glass cards with their prices: tap
  one to hang it. Glass tabs on top pick the category; a glass bar at the
  bottom shows the piece, its size and the wall colours. On phones the cards
  become a strip above the bar. Artwork is never cropped.
*/

export interface WallPiece {
  slug: string;
  title: string;
  artist: string;
  city: string;
  price: number;
  category: string;
  size: RealSize;
  /** false when the size couldn't be read and a typical size is shown */
  sizeKnown: boolean;
  mat: "ivory" | "stone" | "charcoal";
  palette: string[];
  image: { src: string; width: number; height: number; alt: string };
  /** a paid boost is running (D75): listed first, tagged "Promoted" */
  promoted?: boolean;
}

const PAINTS: [string, string][] = [
  ["Gallery white", "#f2eee7"],
  ["Warm chalk", "#e6dccb"],
  ["Sage", "#b4bfa8"],
  ["Dusty blue", "#a7b6c4"],
  ["Blush", "#e3c6bb"],
  ["Terracotta", "#b5654a"],
  ["Ochre", "#c79a45"],
  ["Deep teal", "#1f4f4e"],
  ["Navy", "#25304a"],
  ["Charcoal", "#34312e"],
];


/** the big soft word behind the artwork */
const WORDS: Record<string, string> = {
  all: "ART",
  paintings: "PAINTINGS",
  sketches: "SKETCHES",
  manga: "MANGA",
  "truck-art": "TRUCK ART",
  sculpture: "SCULPTURE",
  crafts: "CRAFTS",
};

const TABS = [
  { label: "All", slug: "all" },
  ...categoryNav.map((c) => ({ label: c.label, slug: c.href.split("/").pop() ?? c.href })),
];

/* furniture and room, in inches */
/* glass card widths by distance from the big piece (1 = nearest) */
const CARD_W = [0, 200, 172, 148];
/* one curve for every slide in the room: quick start, long soft landing */
const EASE_SLIDE = "cubic-bezier(.22,1,.36,1)";
const SOFA = { w: 84, h: 32 }; // a 7 ft sofa
const CONSOLE = { w: 48, h: 30 };
const FLOOR_IN = 12; // floor showing below the wall
const FRONT_IN = 3; // furniture stands a little in front of the wall
const LABEL_PX = 64; // room kept for the label under a hanging piece
const TOP_PX = 64; // room kept for the glass tabs

/** sketches sit on solid white cards: their paper shouldn't look see-through */
const GLASS =
  // a light blur: a strong one is redrawn for every card on every frame they move
  // (phones: none at all, like the header, so the card strip scrolls smoothly)
  "bg-white/30 ring-1 ring-white/60 backdrop-blur-md backdrop-saturate-150 shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_12px_32px_-14px_rgb(30_20_10/0.45)] max-sm:bg-white/55 max-sm:backdrop-blur-none";
/* on a dark wall the glass is more frosted, so dark text on it stays readable */
const GLASS_DARK_WALL =
  "bg-white/65 ring-1 ring-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_12px_32px_-14px_rgb(0_0_0/0.55)] max-sm:bg-white/80 max-sm:backdrop-blur-none";
/* small glass bits inside the room (selected tab, size chip, "Hang it") */
const GLASS_CHIP = "bg-white/45 ring-1 ring-white/70 backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** a soft, liveable wall paint from an artwork colour (mixed towards warm white) */
function paintFrom(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const mix = (v: number, w: number) => Math.round(v * 0.38 + w * 0.62);
  return `#${[mix(r, 242), mix(g, 236), mix(b, 226)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

interface Box {
  left: number;
  bottom: number;
  width: number;
  height: number;
}
interface Placement {
  /** px per inch for the room (sofa, plants, floor) */
  ppi: number;
  /** px per inch for the piece: drawn big on its own scale (D72) */
  artPpi: number;
  floorPx: number;
  art: Box;
  furniture: Box;
}

/** where everything goes, in px; `base` is room kept at the bottom for the glass bar */
function place(piece: WallPiece, w: number, h: number, base: number, phone: boolean): Placement {
  const view = w >= 1024 ? 150 : w >= 640 ? 120 : 100; // inches of wall across the screen
  const avail = Math.max(200, h - base - TOP_PX);
  const r = piece.image.width / piece.image.height;
  const artW = Math.min(piece.size.w, piece.size.h * r); // the real shape, never cropped
  const artH = artW / r;
  const furn = piece.size.standing ? CONSOLE : SOFA;
  const top = furn.h - FRONT_IN;

  // 1. the room: sofa / console, plants and floor always fully in view, in the
  //    lower part of the wall (D72)
  const ppi = Math.min(w / view, (avail * (phone ? 0.28 : 0.3)) / (FLOOR_IN + top));
  const floorPx = base + FLOOR_IN * ppi;
  const seat = floorPx + top * ppi; // the top of the sofa back / console, from the bottom

  // 2. the piece: as big as the wall above the furniture allows. It is drawn on its
  //    own scale so it is easy to see; the glass bar gives its real size.
  const gapPx = piece.size.standing ? 0 : LABEL_PX + 14; // room for the label under a hanging piece
  const headPx = piece.size.standing ? 60 : 16; // a standing piece has its label above it
  const space = Math.max(80, h - TOP_PX - seat - gapPx - headPx);
  // the widest it may be: on computers it leaves room for a side card each way
  const artPpi = Math.min(space / artH, (w * (phone ? 0.88 : 0.56)) / artW);
  const aw = artW * artPpi;
  const ah = artH * artPpi;

  // furniture stretches so it is always a little wider than the piece above it
  const fw = Math.max(furn.w * ppi, aw * (piece.size.standing ? 1.5 : 1.15));
  return {
    ppi,
    artPpi,
    floorPx,
    art: { left: w / 2 - aw / 2, bottom: seat + gapPx, width: aw, height: ah },
    furniture: { left: w / 2 - fw / 2, bottom: floorPx - FRONT_IN * ppi, width: fw, height: furn.h * ppi },
  };
}

function Sofa() {
  return (
    <svg viewBox="0 0 840 320" className="size-full" aria-hidden preserveAspectRatio="none">
      <rect x="22" y="300" width="14" height="20" rx="3" fill="#8a6542" />
      <rect x="804" y="300" width="14" height="20" rx="3" fill="#8a6542" />
      <rect x="50" y="18" width="740" height="180" rx="44" fill="#e7e0d4" />
      <rect x="50" y="18" width="740" height="60" rx="30" fill="#f1ebe1" opacity=".8" />
      <rect x="0" y="96" width="118" height="196" rx="48" fill="#ddd5c7" />
      <rect x="722" y="96" width="118" height="196" rx="48" fill="#ddd5c7" />
      <rect x="96" y="160" width="324" height="104" rx="26" fill="#ece5da" />
      <rect x="420" y="160" width="324" height="104" rx="26" fill="#e9e2d6" />
      <rect x="20" y="250" width="800" height="52" rx="16" fill="#d2c8b8" />
    </svg>
  );
}

function Console() {
  return (
    <svg viewBox="0 0 480 300" className="size-full" aria-hidden preserveAspectRatio="none">
      <rect x="24" y="16" width="14" height="284" fill="#8f6a45" />
      <rect x="442" y="16" width="14" height="284" fill="#8f6a45" />
      <rect x="24" y="196" width="432" height="10" fill="#9c764e" />
      <rect x="0" y="0" width="480" height="22" rx="3" fill="#b88a5a" />
      <rect x="0" y="0" width="480" height="6" rx="3" fill="#c99d6e" />
    </svg>
  );
}

/** a leafy plant in a stone pot (soft, slightly out of focus) */
function Plant({ tall }: { tall?: boolean }) {
  const leaves: [number, number, string][] = tall
    ? [[-34, 250, "#6f8a5b"], [-14, 300, "#5d7a4c"], [6, 330, "#728f5e"], [24, 280, "#5a7549"], [42, 230, "#7f9a69"], [-50, 190, "#86a070"], [58, 170, "#668253"]]
    : [[-60, 170, "#86a070"], [-36, 220, "#6f8a5b"], [-12, 250, "#5d7a4c"], [12, 240, "#728f5e"], [36, 210, "#5a7549"], [60, 160, "#7f9a69"]];
  return (
    <svg viewBox="0 0 200 420" className="size-full" aria-hidden>
      {leaves.map(([a, len, c], i) => (
        <ellipse key={i} cx="100" cy={330 - len / 2} rx={len * 0.13} ry={len / 2} fill={c} transform={`rotate(${a} 100 330)`} />
      ))}
      <path d="M58 326 h84 l-11 92 h-62z" fill="#e3dbcf" />
      <rect x="52" y="318" width="96" height="14" rx="4" fill="#ece5da" />
    </svg>
  );
}

/** the page each tab belongs to: Explore for "All", otherwise the category page */
const tabHref = (slug: string) => (slug === "all" ? "/explore" : `/category/${slug}`);

export function WallView({
  pieces: allPieces,
  initialCat = "all",
  heading = "See it on your wall",
}: {
  pieces: WallPiece[];
  /** which tab is open first ("all" or a category slug) */
  initialCat?: string;
  /** the page's main heading (read by screen readers and search engines) */
  heading?: string;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [cat, setCat] = useState<string>(initialCat);
  const [paint, setPaint] = useState<{ name: string; hex: string }>({ name: PAINTS[0][0], hex: PAINTS[0][1] });
  const [furniture, setFurniture] = useState(true);

  /* Explore only: the kinds of art this visitor likes come first (D77, read from their device once, before the first paint) */
  const [taste, setTaste] = useState<Taste | null>(null);
  useLayoutEffect(() => {
    if (initialCat !== "all") {
      noteTaste(initialCat, 1); // opening a category page
      return;
    }
    const t = readTaste();
    if (hasTaste(t)) setTaste(t); // eslint-disable-line react-hooks/set-state-in-effect -- read once on arrival
  }, [initialCat]);
  const ordered = useMemo(() => (taste ? sortByTaste(allPieces, taste) : allPieces), [allPieces, taste]);
  const pieces = cat === "all" ? ordered : ordered.filter((a) => a.category === cat);
  const piece = pieces[Math.min(index, pieces.length - 1)];
  const fromArt = piece?.palette[0] ? paintFrom(piece.palette[0]) : null;
  const dark = luminance(paint.hex) < 0.22;
  const glass = dark ? GLASS_DARK_WALL : GLASS;

  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /*
    CHANGING PIECE, SMOOTHLY: the pieces travel instead of popping.
    Right before a change we measure where every card and the big piece are
    on screen at that moment (even mid-drag or mid-animation). After the
    change, each one travels from there to its new place: the card you
    picked grows into the big spot, the old big piece shrinks into its card
    place, cards slide along, and new cards come in from the side you're
    heading to. Transform and opacity only, all on one easing curve.
  */
  const dragLayerRef = useRef<HTMLDivElement>(null);
  const snap = useRef<{ cat: string; index: number; main: string; rects: Map<string, DOMRect> } | null>(null);
  const measure = useCallback(() => {
    const rects = new Map<string, DOMRect>();
    const scene = sceneRef.current;
    if (!scene) return rects;
    const o = scene.getBoundingClientRect();
    const rel = (r: DOMRect) => new DOMRect(r.left - o.left, r.top - o.top, r.width, r.height);
    scene.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => rects.set(el.dataset.card!, rel(el.getBoundingClientRect())));
    const art = artRef.current;
    if (art?.dataset.main) rects.set(art.dataset.main, rel(art.getBoundingClientRect()));
    return rects;
  }, []);

  /** show piece i, travelling from wherever everything is right now */
  const jump = useCallback(
    (i: number) => {
      const n = pieces.length;
      if (!n) return;
      const next = ((i % n) + n) % n;
      if (next === index) return;
      snap.current = { cat, index, main: pieces[index]?.slug ?? "", rects: measure() };
      if (dragLayerRef.current) dragLayerRef.current.style.transform = "";
      setIndex(next);
    },
    [pieces, index, cat, measure],
  );
  const go = useCallback((d: number) => jump(index + d), [jump, index]);

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    const prev = snap.current;
    snap.current = null;
    if (!scene || !prev || prev.cat !== cat || prev.index === index || prefersReducedMotion()) return;
    const n = pieces.length;
    const o = scene.getBoundingClientRect();
    const rel = (r: DOMRect) => new DOMRect(r.left - o.left, r.top - o.top, r.width, r.height);
    const step = (index - prev.index + n) % n;
    const dir = step <= n / 2 ? 1 : -1; // 1 = moving to the next pieces
    const timing = { duration: 620, easing: EASE_SLIDE };

    // the big piece: grow out of its card (where it was a moment ago), or slide in
    const art = artRef.current;
    if (art && piece) {
      const to = rel(art.getBoundingClientRect());
      const from = prev.rects.get(piece.slug);
      if (from && to.width > 0) {
        const k = Math.min(from.width / to.width, from.height / to.height);
        const dx = from.left + (from.width - to.width * k) / 2 - to.left;
        const dy = from.top + (from.height - to.height * k) / 2 - to.top;
        art.animate(
          [
            { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0.85 },
            { transformOrigin: "0 0", transform: "none", opacity: 1 },
          ],
          timing,
        );
      } else {
        art.animate([{ transform: `translateX(${dir * 90}px) scale(.94)`, opacity: 0 }, { transform: "none", opacity: 1 }], timing);
      }
    }

    // every card: from where it was (its old card place, the big spot, or off to the side)
    scene.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
      const slug = el.dataset.card!;
      el.getAnimations().forEach((a) => {
        if (!(a instanceof CSSTransition)) a.cancel();
      });
      const final = el.style.transform;
      const endOpacity = Number(el.style.opacity || 1);
      const to = rel(el.getBoundingClientRect());
      const from = prev.rects.get(slug);
      const start = from
        ? `translate3d(${from.left}px, ${from.top}px, 0) scale(${from.width / CARD_W[1]})`
        : `translate3d(${to.left + dir * 70}px, ${to.top}px, 0) scale(${(to.width / CARD_W[1]) * 0.9})`;
      el.animate(
        [
          { transform: start, opacity: from ? (slug === prev.main ? 0.6 : endOpacity) : 0 },
          { transform: final, opacity: endOpacity },
        ],
        timing,
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the piece changes
  }, [index, cat]);

  /* keep the chosen piece's thumbnail in view in the strip */
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (strip && thumb) {
      strip.scrollTo({
        left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }, [index, cat]);

  /* on a phone the tab row scrolls: keep the chosen category in view */
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && tab && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.clientWidth / 2, behavior: "auto" });
    }
  }, [cat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /*
    DRAG TO ROLL (like the homepage ring): the cards and the big piece follow
    the mouse or finger, and every time you drag one card's width the next
    piece rolls in, so a long drag rolls through several pieces one by one.
    Let go: a flick or a part-way drag rolls one more; a tiny drag springs
    back. The room never stays pushed aside: releasing the button anywhere,
    leaving the window or losing the pointer all end the drag. A drag never
    opens a piece. Tabs, tools, the thumbnail strip and the bottom bar
    (data-no-drag) work as normal.
  */
  const justDragged = useRef(false);
  const [dragging, setDragging] = useState(false);
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  }, [go]);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || pieces.length < 2) return;
    if ((e.target as Element).closest("[data-no-drag]")) return;
    const scene = e.currentTarget;
    const layer = dragLayerRef.current;
    const stepPx = scene.clientWidth < 768 ? 110 : 170; // drag this far to roll one piece
    const startY = e.clientY;
    let anchor = e.clientX; // where the current roll started
    let offset = 0;
    let drag = false;
    let done = false;
    let last = { x: e.clientX, t: performance.now() };
    let v = 0; // px per ms, for flicks
    justDragged.current = false;
    const show = (x: number) => {
      if (layer) layer.style.transform = x ? `translate3d(${x}px, 0, 0)` : "";
    };

    const end = (ev?: PointerEvent) => {
      if (done) return;
      done = true;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", cancelAll);
      scene.removeEventListener("lostpointercapture", cancelAll);
      if (!drag) return;
      justDragged.current = true; // swallow the click that follows
      setDragging(false);
      const roll =
        !!ev && ev.type !== "pointercancel" && (Math.abs(offset) > stepPx * 0.4 || (Math.abs(v) > 0.45 && Math.abs(offset) > 12));
      if (roll) {
        goRef.current(offset < 0 ? 1 : -1);
      } else {
        const from = layer?.style.transform;
        show(0);
        if (layer && from && !prefersReducedMotion())
          layer.animate([{ transform: from }, { transform: "none" }], { duration: 380, easing: EASE_SLIDE });
      }
      show(0);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (ev.pointerType === "mouse" && ev.buttons === 0) return end(ev); // button released somewhere we didn't hear
      offset = ev.clientX - anchor;
      if (!drag) {
        if (Math.abs(offset) < 8 || Math.abs(offset) < Math.abs(ev.clientY - startY)) return;
        drag = true;
        setDragging(true);
        try {
          scene.setPointerCapture(ev.pointerId);
        } catch {}
      }
      const now = performance.now();
      v = (ev.clientX - last.x) / Math.max(1, now - last.t);
      last = { x: ev.clientX, t: now };
      if (Math.abs(offset) >= stepPx) {
        // dragged a full card: roll to the next piece and start counting again
        show(offset * 0.85); // measured where it is now...
        goRef.current(offset < 0 ? 1 : -1); // ...then the pieces travel on from there
        anchor = ev.clientX;
        offset = 0;
        return;
      }
      show(offset * 0.85);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) end(ev);
    };
    const cancelAll = () => end();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", cancelAll);
    scene.addEventListener("lostpointercapture", cancelAll);
  };

  if (!piece) return null;

  const phone = (box?.w ?? 1024) < 768;
  const base = phone ? 262 : 92;
  const p = box ? place(piece, box.w, box.h, base, phone) : null;
  const ink = dark ? "text-paper" : "text-ink";
  const soft = dark ? "text-paper/75" : "text-ink/70";
  const word = WORDS[cat] ?? "ART";

  /* the floating glass cards either side (computers and tablets) */
  const cards: { a: WallPiece; i: number; side: 1 | -1; k: number }[] = [];
  if (!phone && pieces.length > 1) {
    const m = pieces.length - 1;
    const right = Math.min(3, Math.ceil(m / 2));
    const left = Math.min(3, Math.floor(m / 2));
    for (let k = 1; k <= right; k++) {
      const i = (index + k) % pieces.length;
      cards.push({ a: pieces[i], i, side: 1, k });
    }
    for (let k = 1; k <= left; k++) {
      const i = (index - k + pieces.length * 4) % pieces.length;
      cards.push({ a: pieces[i], i, side: -1, k });
    }
  }
  const cardBox = (side: 1 | -1, k: number) => {
    if (!p || !box) return { left: 0, top: 0, width: 0, height: 0 };
    const gap = Math.max(p.art.width / 2 + 44, 150);
    let off = gap;
    for (let j = 1; j < k; j++) off += CARD_W[j] + 16;
    const width = CARD_W[k];
    const height = width * 1.34;
    const artMid = box.h - (p.art.bottom + p.art.height / 2);
    const mid = Math.min(Math.max(artMid, box.h * 0.36), box.h * 0.52);
    const left = side === 1 ? box.w / 2 + off : box.w / 2 - off - width;
    return { left, top: mid - height / 2 + (k - 1) * 10, width, height };
  };

  return (
    <section className="h-[calc(100svh-4.5rem)] min-h-[640px] bg-paper sm:p-4">
      <h1 className="sr-only">{cat === initialCat ? heading : (TABS.find((t) => t.slug === cat)?.label ?? heading)}</h1>
      <div
        ref={sceneRef}
        onPointerDown={onPointerDown}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (justDragged.current) {
            e.preventDefault();
            e.stopPropagation();
            justDragged.current = false;
          }
        }}
        className={cn(
          "relative size-full touch-pan-y overflow-hidden select-none sm:rounded-[1.75rem]",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {/* ---------- the room ---------- */}
        <div
          className="texture-grain absolute inset-x-0 top-0 transition-colors duration-700"
          style={{ bottom: p?.floorPx ?? 0, backgroundColor: paint.hex }}
        >
          {/* window light */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(112deg, transparent 8%, rgb(255 255 255 / .22) 14%, transparent 22%, transparent 26%, rgb(255 255 255 / .16) 31%, transparent 38%), radial-gradient(60% 70% at 50% 18%, rgb(255 255 255 / .28), transparent 70%), linear-gradient(to bottom, transparent 55%, rgb(0 0 0 / .10))",
            }}
          />
          {/* the big soft word */}
          {box && p && (
            <p
              aria-hidden
              className="font-display absolute inset-x-0 text-center leading-none font-bold tracking-tight whitespace-nowrap transition-colors duration-700"
              style={{
                fontSize: Math.min((box.w * 1.45) / word.length, box.h * 0.34),
                top: Math.max(TOP_PX, box.h - p.art.bottom - p.art.height * 0.75 - Math.min((box.w * 1.45) / word.length, box.h * 0.34) * 0.6),
                color: dark
                  ? `color-mix(in oklab, ${paint.hex} 82%, white)`
                  : `color-mix(in oklab, ${paint.hex} 84%, #2a2118)`,
              }}
            >
              {word}
            </p>
          )}
          {p && (
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 border-t border-black/5"
              style={{ height: 4 * p.ppi, background: `color-mix(in oklab, ${paint.hex} 50%, #fbf8f3)` }}
            />
          )}
        </div>

        {/* floor */}
        {p && (
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0"
            style={{
              height: Math.max(0, p.floorPx),
              background:
                "linear-gradient(to bottom, rgb(0 0 0 / .14), transparent 18%), repeating-linear-gradient(90deg, rgb(0 0 0 / .045) 0 1px, transparent 1px 150px), linear-gradient(to bottom, #c9a983, #b48f66)",
            }}
          />
        )}

        {p && box && (
          <>
            {/* plants and furniture, for a real room and real scale */}
            {furniture && (
              <>
                <div
                  aria-hidden
                  className="absolute z-[5] blur-[1.5px]"
                  style={{
                    left: p.furniture.left - 34 * p.ppi,
                    bottom: p.floorPx - 2 * p.ppi,
                    width: 26 * p.ppi,
                    height: 56 * p.ppi,
                  }}
                >
                  <Plant tall />
                </div>
                <div
                  aria-hidden
                  className="absolute z-[5] blur-[1px]"
                  style={{
                    left: p.furniture.left + p.furniture.width + 6 * p.ppi,
                    bottom: p.floorPx - 2 * p.ppi,
                    width: 22 * p.ppi,
                    height: 44 * p.ppi,
                  }}
                >
                  <Plant />
                </div>
                <div
                  aria-hidden
                  className="absolute rounded-[50%] blur-md"
                  style={{
                    left: p.furniture.left - 4 * p.ppi,
                    width: p.furniture.width + 8 * p.ppi,
                    bottom: p.furniture.bottom - 2 * p.ppi,
                    height: 5 * p.ppi,
                    background: "rgb(40 28 16 / .25)",
                  }}
                />
                <div
                  aria-hidden
                  className="absolute z-[6] transition-[left,width,height,bottom] duration-500 motion-reduce:transition-none"
                  style={{
                    left: p.furniture.left,
                    bottom: p.furniture.bottom,
                    width: p.furniture.width,
                    height: p.furniture.height,
                  }}
                >
                  {piece.size.standing ? <Console /> : <Sofa />}
                </div>
              </>
            )}
            {!furniture && piece.size.standing && (
              <div
                aria-hidden
                className="absolute h-1 rounded-full bg-black/15 blur-[2px]"
                style={{ left: p.art.left - 6, width: p.art.width + 12, bottom: p.art.bottom - 2 }}
              />
            )}

            {/* the cards, the big piece and its label move together while dragging */}
            <div ref={dragLayerRef} className="absolute inset-0 z-20 will-change-transform">
            {/* the floating glass cards */}
            {cards.map(({ a, i, side, k }) => {
              const c = cardBox(side, k);
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Hang ${a.title}, ${formatPKR(a.price)}`}
                  data-paint-frame
                  data-card={a.slug}
                  className={cn(
                    "group absolute top-0 left-0 z-10 flex flex-col rounded-2xl p-2 text-left transition-[transform,translate,opacity,background-color] duration-[680ms] ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:bg-white/70 motion-reduce:transition-none",
                    glass,
                  )}
                  // moved and sized with transform only: sliding cards never re-measure the page
                  style={{
                    width: CARD_W[1],
                    height: CARD_W[1] * 1.34,
                    transform: `translate3d(${c.left}px, ${c.top}px, 0) scale(${c.width / CARD_W[1]})`,
                    transformOrigin: "0 0",
                    opacity: k === 3 ? 0.7 : 1,
                  }}
                >
                  <span className={"relative block min-h-0 flex-1"}>
                    <Image
                      src={a.image.src}
                      alt=""
                      width={a.image.width}
                      height={a.image.height}
                      sizes="200px"
                      draggable={false}
                      className="absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] object-contain"
                    />
                  </span>
                  {a.promoted && <PromotedTag className="mt-1.5 self-start" small />}
                  <span className={cn("truncate text-[0.6875rem] font-semibold text-ink/75", a.promoted ? "mt-0.5" : "mt-1.5")}>{a.title}</span>
                  <span className="text-[0.875rem] font-bold text-ink tabular-nums">{formatPKR(a.price)}</span>
                  <span
                    className={cn(
                      "absolute -top-4 -right-4 grid size-14 place-items-center rounded-full text-[0.5625rem] font-bold tracking-wider text-ink uppercase shadow-lg transition-all duration-300",
                      GLASS_CHIP,
                      side === 1 && k === 1 ? "scale-100 opacity-100" : "scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100",
                    )}
                  >
                    Hang it
                  </span>
                </button>
              );
            })}

            {/* the artwork, drawn big (D72); clicking it opens the piece's page */}
            <div
              ref={artRef}
              key={piece.slug}
              data-main={piece.slug}
              className="absolute z-20"
              style={{ left: p.art.left, bottom: p.art.bottom, width: p.art.width, height: p.art.height }}
            >
              <TransitionLink
                href={`/artwork/${piece.slug}`}
                aria-label={`Open ${piece.title}, ${formatPKR(piece.price)}`}
                draggable={false}
                className="block size-full cursor-pointer rounded-sm transition-transform duration-500 ease-out hover:scale-[1.015] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none"
              >
              {piece.size.standing ? (
                <Image
                  src={piece.image.src}
                  alt={piece.image.alt}
                  width={piece.image.width}
                  height={piece.image.height}
                  sizes="(min-width: 1024px) 30vw, 60vw"
                  draggable={false}
                  className="size-full object-contain drop-shadow-[0_10px_12px_rgb(30_20_10/0.35)]"
                />
              ) : (
                /* no mat or frame: the piece sits straight on the wall (D70);
                   the shadow follows its own shape, so cut-outs look right too */
                <Image
                  src={piece.image.src}
                  alt={piece.image.alt}
                  width={piece.image.width}
                  height={piece.image.height}
                  sizes="(min-width: 1024px) 45vw, 80vw"
                  draggable={false}
                  className="block size-full object-contain"
                  style={{
                    filter: `${piece.category === "sketches" ? "brightness(1.05) contrast(1.06) " : ""}drop-shadow(0 ${Math.round(Math.min(12, 1.2 * p.artPpi))}px ${Math.round(Math.min(16, 1.6 * p.artPpi))}px rgb(20 14 8 / .38)) drop-shadow(0 1px 2px rgb(20 14 8 / .2))`,
                  }}
                />
              )}
              </TransitionLink>
            </div>

            {/* name and price beneath the piece */}
            <div
              key={`l-${piece.slug}`}
              className={cn("absolute z-20 w-max max-w-[16rem] -translate-x-1/2 text-center", ink)}
              style={
                piece.size.standing
                  ? { left: box.w / 2, top: box.h - p.art.bottom - p.art.height - 52 }
                  : { left: box.w / 2, top: box.h - p.art.bottom + Math.min(20, Math.max(10, 1.6 * p.artPpi)) }
              }
            >
              {piece.promoted && <PromotedTag className="mb-1" tone={dark ? "light" : "dark"} />}
              <p className="font-display text-[1rem] leading-tight font-semibold">{piece.title}</p>
              <p className={cn("text-[0.8125rem] font-bold tabular-nums", soft)}>{formatPKR(piece.price)}</p>
            </div>
            </div>
          </>
        )}

        {/* ---------- glass tabs: the six worlds ---------- */}
        <nav data-no-drag aria-label="Categories" className="absolute inset-x-0 top-3 z-30 flex justify-center px-3 sm:top-4">
          <div ref={tabsRef} className={cn("relative flex max-w-full gap-0.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none]", glass)}>
            {TABS.map((c) => {
              const count = c.slug === "all" ? allPieces.length : allPieces.filter((a) => a.category === c.slug).length;
              const on = cat === c.slug;
              return (
                <button
                  key={c.slug}
                  type="button"
                  disabled={count === 0}
                  aria-pressed={on}
                  onClick={() => {
                    if (c.slug !== "all") noteTaste(c.slug, 1);
                    setCat(c.slug);
                    setIndex(0);
                    // keep the address in step, so a refresh or a shared link opens this tab
                    window.history.replaceState(null, "", tabHref(c.slug));
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition",
                    on ? `text-ink ${GLASS_CHIP}` : "text-ink/70 hover:text-ink",
                    count === 0 && "cursor-not-allowed opacity-40",
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* "Sorted for you" note, with a way to undo it (Explore, All tab) */}
        {taste && cat === "all" && (
          <div data-no-drag className="absolute inset-x-0 top-[3.6rem] z-30 flex justify-center sm:top-[4.1rem]">
            <p className={cn("flex items-center gap-2 rounded-full px-3 py-1 text-[0.6875rem] font-semibold text-ink/75", glass)}>
              Showing more of what you like
              <button
                type="button"
                onClick={() => {
                  resetTaste();
                  setTaste(null);
                  setIndex(0);
                }}
                className="underline underline-offset-2 hover:text-ink"
              >
                Reset
              </button>
            </p>
          </div>
        )}

        {/* ---------- left rail ---------- */}
        <div data-no-drag className={cn("absolute top-1/2 left-3 z-30 flex -translate-y-1/2 flex-col gap-1 rounded-full p-1 sm:left-4", glass)}>
          <button
            type="button"
            onClick={() => setFurniture((f) => !f)}
            aria-pressed={furniture}
            aria-label="Show sofa and plants"
            title="Show sofa and plants"
            className={cn("grid size-9 place-items-center rounded-full transition", furniture ? "bg-ink text-paper" : "text-ink/70 hover:bg-white/50")}
          >
            <SofaIcon size={16} aria-hidden />
          </button>
          {fromArt && (
            <button
              type="button"
              onClick={() => setPaint({ name: "From the artwork", hex: fromArt })}
              aria-label="Paint the wall a colour from this artwork"
              title="Wall colour from the artwork"
              className={cn("grid size-9 place-items-center rounded-full transition", paint.hex === fromArt ? "bg-ink text-paper" : "text-ink/70 hover:bg-white/50")}
            >
              <Sparkles size={16} aria-hidden />
            </button>
          )}
          <TransitionLink
            href={`/artwork/${piece.slug}`}
            aria-label="Open this piece"
            title="Open this piece"
            className="grid size-9 place-items-center rounded-full text-ink/70 transition hover:bg-white/50"
          >
            <Eye size={16} aria-hidden />
          </TransitionLink>
        </div>

        {/* previous / next */}
        {!phone && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous piece"
              className={cn("absolute top-1/2 left-20 z-30 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink transition hover:bg-white/50", glass)}
            >
              <ChevronLeft size={16} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next piece"
              className={cn("absolute top-1/2 right-5 z-30 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink transition hover:bg-white/50", glass)}
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          </>
        )}

        {/* phone: the pieces as a glass strip */}
        {phone && (
          <div ref={stripRef} data-no-drag className="absolute inset-x-0 bottom-[8.5rem] z-30 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none]">
            {pieces.map((a, i) => (
              <button
                key={a.slug}
                type="button"
                data-i={i}
                onClick={() => jump(i)}
                aria-label={`${a.title}, ${formatPKR(a.price)}`}
                aria-current={i === index}
                data-paint-frame
                className={cn(
                  "flex w-[6.25rem] shrink-0 flex-col rounded-xl p-1.5 text-left transition",
                  glass,
                  i === index && "ring-2 ring-ink",
                )}
              >
                <span className={"relative block h-[4.5rem]"}>
                  <Image src={a.image.src} alt="" width={a.image.width} height={a.image.height} sizes="100px" className="absolute inset-1 h-[calc(100%-0.5rem)] w-[calc(100%-0.5rem)] object-contain" />
                </span>
                <span className="mt-1 text-[0.6875rem] font-bold text-ink tabular-nums">{formatPKR(a.price)}</span>
                {a.promoted && <PromotedTag className="mt-0.5 self-start" small />}
              </button>
            ))}
          </div>
        )}

        {/* ---------- glass bar: piece, size, wall colour ---------- */}
        <div
          data-no-drag
          className={cn(
            "absolute inset-x-3 bottom-3 z-30 mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl px-3 py-2.5 sm:bottom-5 sm:flex-nowrap sm:px-4",
            GLASS,
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
            <span className={"relative block size-11 shrink-0"}>
              <Image src={piece.image.src} alt="" width={piece.image.width} height={piece.image.height} sizes="44px" className="absolute inset-1 h-[calc(100%-0.5rem)] w-[calc(100%-0.5rem)] object-contain" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.8125rem] font-semibold text-ink sm:max-w-[11rem]">{piece.title}</span>
              <span className="block truncate text-[0.6875rem] text-ink/65">
                {piece.artist} · <span className="font-bold text-ink tabular-nums">{formatPKR(piece.price)}</span>
              </span>
            </span>
          </div>

          <div className="shrink-0">
            <p className="text-[0.625rem] font-semibold tracking-wide text-ink/60 uppercase">{piece.sizeKnown ? "Real size" : "Size"}</p>
            <p className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold text-ink tabular-nums", GLASS_CHIP)}>
              {piece.sizeKnown ? formatInches(piece.size) : "Not listed"}
            </p>
          </div>

          <div className="w-full min-w-0 sm:w-auto sm:flex-1">
            <p className="text-[0.625rem] font-semibold tracking-wide text-ink/60 uppercase">
              Wall · <span className="normal-case">{paint.name}</span>
            </p>
            <div role="group" aria-label="Wall colour" className="mt-0.5 flex items-center gap-1.5 overflow-x-auto py-1 pl-0.5 [scrollbar-width:none]">
              {PAINTS.map(([name, hex]) => (
                <button
                  key={hex}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={paint.hex === hex}
                  onClick={() => setPaint({ name, hex })}
                  className={cn(
                    "size-5 shrink-0 rounded-full ring-1 ring-ink/15 transition-transform active:scale-90",
                    paint.hex === hex && "ring-2 ring-ink ring-offset-2 ring-offset-white",
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <label
                title="Any colour"
                className="relative grid size-5 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full ring-1 ring-ink/15"
                style={{ background: "conic-gradient(#e4572e, #e9a23b, #b4bfa8, #1e8c8a, #34437e, #ff4f8b, #e4572e)" }}
              >
                <span className="sr-only">Pick any wall colour</span>
                <input
                  type="color"
                  value={paint.hex}
                  onChange={(e) => setPaint({ name: "Your colour", hex: e.target.value })}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          <TransitionLink
            href={`/artwork/${piece.slug}`}
            className="hidden shrink-0 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-paper transition hover:bg-ink/85 sm:inline-block"
          >
            View piece
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
