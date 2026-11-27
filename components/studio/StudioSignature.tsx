import type { CategorySlug } from "@/lib/types";

/*
  StudioSignature — each studio's own hero effect, drawn once when you
  arrive (docs/ANIMATION-PLAN.md, Stage 4). It sits BEHIND the hero content
  (z-index -1), so it never covers text or artwork, and uses the shared
  entrance classes in styles/motion.css (so reduced motion is respected).

    Paintings  → three wide brushstrokes paint across the background
    Sketches   → pencil hatching draws itself line by line
    Manga      → speed lines burst out behind the title
    Sculpture  → a spotlight beam falls from above
    Truck Art  → painted truck-art flowers bloom around the edges
    Crafts     → a running stitch sews itself across, cross-stitches appear
*/

const D = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

function Paintings() {
  const strokes = [
    { d: "M-40 120 C 240 40, 520 200, 880 90", c: "#e9a23b", w: 70, d0: 150, o: 0.35 },
    { d: "M-40 330 C 300 250, 600 420, 920 300", c: "#d4607a", w: 54, d0: 420, o: 0.28 },
    { d: "M-40 520 C 260 470, 640 600, 940 500", c: "#1e8c8a", w: 62, d0: 680, o: 0.25 },
  ];
  return (
    <svg className="rv-draw absolute inset-0 size-full" viewBox="0 0 900 600" preserveAspectRatio="none">
      {strokes.map((s) => (
        <path
          key={s.c}
          d={s.d}
          pathLength={1}
          fill="none"
          stroke={s.c}
          strokeOpacity={s.o}
          strokeWidth={s.w}
          strokeLinecap="round"
          style={{ ...D(s.d0), transitionDuration: "1.6s" }}
        />
      ))}
    </svg>
  );
}

function Sketches() {
  const lines = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg className="rv-draw absolute top-[8%] right-[4%] h-[60%] w-[38%]" viewBox="0 0 300 300" preserveAspectRatio="none">
      {lines.map((i) => (
        <path
          key={i}
          d={`M${20 + i * 30} 290 L${120 + i * 30} 10`}
          pathLength={1}
          fill="none"
          stroke="#1a1a1a"
          strokeOpacity={0.14}
          strokeWidth={1.6}
          strokeLinecap="round"
          style={{ ...D(200 + i * 90), transitionDuration: "0.9s" }}
        />
      ))}
    </svg>
  );
}

function Manga() {
  const rays = Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2);
  return (
    <svg className="rv-burst absolute top-1/2 left-[28%] size-[130%] -translate-x-1/2 -translate-y-1/2" viewBox="-500 -500 1000 1000" style={D(150)}>
      {rays.map((a, i) => (
        <line
          key={i}
          x1={(Math.cos(a) * 170).toFixed(1)}
          y1={(Math.sin(a) * 170).toFixed(1)}
          x2={(Math.cos(a) * 520).toFixed(1)}
          y2={(Math.sin(a) * 520).toFixed(1)}
          stroke="#0b0b0b"
          strokeOpacity={i % 3 === 0 ? 0.16 : 0.08}
          strokeWidth={i % 3 === 0 ? 3 : 1.5}
        />
      ))}
    </svg>
  );
}

function Sculpture() {
  return (
    <div
      className="rv-beam absolute top-0 left-[52%] h-full w-[46%]"
      style={{
        ...D(200),
        background: "radial-gradient(50% 75% at 50% 0%, rgb(255 248 236 / 0.55), transparent 75%)",
        clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)",
      }}
    />
  );
}

function TruckArt() {
  // Flowers live only in the thin top and bottom margins (fixed distances from
  // the edge, inside the section's padding), so on every screen size they stay
  // clear of the heading, text and artwork.
  const flowers: { pos: React.CSSProperties; size: number; c: string; seed: number }[] = [
    { pos: { left: "4%", top: 26 }, size: 38, c: "#ff5c93", seed: 1 },
    { pos: { left: "46%", top: 30 }, size: 26, c: "#f07b2c", seed: 5 },
    { pos: { right: "5%", top: 24 }, size: 34, c: "#ffd23f", seed: 2 },
    { pos: { right: "4%", bottom: 22 }, size: 40, c: "#ff5c93", seed: 3 },
    { pos: { left: "25%", top: 34 }, size: 22, c: "#1fb5ad", seed: 4 },
  ];
  return (
    <>
      {flowers.map((f, i) => (
        <svg
          key={f.seed}
          className="rv-pop absolute"
          width={f.size}
          height={f.size}
          viewBox="-14 -14 28 28"
          style={{ ...D(250 + i * 140), ...f.pos }}
        >
          {[0, 60, 120].map((r) => (
            <ellipse key={r} rx="4" ry="11" fill={f.c} transform={`rotate(${r + f.seed * 13})`} />
          ))}
          <circle r="4" fill="#ffd23f" />
          <circle r="1.6" fill="#d7261e" />
        </svg>
      ))}
    </>
  );
}

/* A dashed "running stitch" revealed by a thread drawn inside a mask, so
   the stitch keeps its dashes while it sews itself across. */
const STITCHES = [
  { id: "st-a", d: "M-20 140 C 180 90, 360 200, 560 130 S 820 90, 920 150", c: "#34437e", d0: 200 },
  { id: "st-b", d: "M-20 470 C 200 520, 420 410, 620 470 S 840 520, 920 450", c: "#b5532f", d0: 520 },
];

function Crafts() {
  const crosses = [
    { left: "8%", top: "30%", c: "#34437e" },
    { left: "88%", top: "22%", c: "#b5532f" },
    { left: "84%", top: "84%", c: "#34437e" },
    { left: "14%", top: "86%", c: "#b5532f" },
  ];
  return (
    <>
      <svg className="rv-draw absolute inset-0 size-full" viewBox="0 0 900 600" preserveAspectRatio="none">
        <defs>
          {STITCHES.map((t) => (
            <mask key={t.id} id={t.id} maskUnits="userSpaceOnUse" x="-40" y="0" width="980" height="600">
              <path
                d={t.d}
                pathLength={1}
                fill="none"
                stroke="#fff"
                strokeWidth={14}
                strokeLinecap="round"
                style={{ ...D(t.d0), transitionDuration: "1.8s" }}
              />
            </mask>
          ))}
        </defs>
        {STITCHES.map((t) => (
          <path
            key={t.id}
            d={t.d}
            mask={`url(#${t.id})`}
            fill="none"
            stroke={t.c}
            strokeOpacity={0.4}
            strokeWidth={3}
            strokeLinecap="round"
            style={{ strokeDasharray: "14 10", strokeDashoffset: 0, transition: "none" }}
          />
        ))}
      </svg>
      {crosses.map((x, i) => (
        <svg
          key={x.left}
          className="rv-pop absolute"
          width="22"
          height="22"
          viewBox="-10 -10 20 20"
          style={{ ...D(900 + i * 140), left: x.left, top: x.top }}
        >
          <path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke={x.c} strokeOpacity={0.55} strokeWidth={2.6} strokeLinecap="round" />
        </svg>
      ))}
    </>
  );
}

const MAP: Record<CategorySlug, () => React.ReactElement> = {
  paintings: Paintings,
  sketches: Sketches,
  manga: Manga,
  sculpture: Sculpture,
  "truck-art": TruckArt,
  crafts: Crafts,
};

export function StudioSignature({ studio }: { studio: CategorySlug }) {
  const Effect = MAP[studio];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-[1] overflow-hidden">
      <Effect />
    </div>
  );
}
