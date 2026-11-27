import type { CategorySlug } from "@/lib/types";
import { blobPath } from "@/lib/blob";

/*
  StudioSignature — each studio's own hero effect, drawn once when you
  arrive (docs/ANIMATION-PLAN.md, Stage 4). It sits BEHIND the hero content
  (z-index -1), so it never covers text or artwork, and uses the shared
  entrance classes in styles/motion.css (so reduced motion is respected).

    Paintings  → three wide brushstrokes paint across the background
    Sketches   → pencil hatching draws itself line by line
    Woodwork   → carved grooves run across, warm lamplight comes up
    Manga      → speed lines burst out behind the title
    Sculpture  → a spotlight beam falls from above
    Crafts     → painted truck-art flowers bloom around the edges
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

function Woodwork() {
  return (
    <>
      <div
        className="rv-fade absolute inset-0"
        style={{
          ...D(200),
          transitionDuration: "2s",
          background: "radial-gradient(55% 60% at 30% 25%, rgb(255 190 110 / 0.22), transparent 70%)",
        }}
      />
      {[18, 46, 74].map((top, i) => (
        <div
          key={top}
          className="rv-grow-x absolute inset-x-0 h-[2px]"
          style={{
            ...D(300 + i * 220),
            top: `${top}%`,
            background: "linear-gradient(to bottom, rgb(0 0 0 / 0.45), rgb(255 200 150 / 0.18))",
          }}
        />
      ))}
    </>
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

function Crafts() {
  const flowers = [
    { left: "4%", top: "10%", size: 46, c: "#ff5c93", seed: 1 },
    { left: "92%", top: "14%", size: 38, c: "#ffd23f", seed: 2 },
    { left: "90%", top: "78%", size: 52, c: "#ff5c93", seed: 3 },
    { left: "6%", top: "82%", size: 34, c: "#1fb5ad", seed: 4 },
    { left: "48%", top: "6%", size: 28, c: "#f07b2c", seed: 5 },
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
          style={{ ...D(250 + i * 140), left: f.left, top: f.top }}
        >
          {[0, 60, 120].map((r) => (
            <ellipse key={r} rx="4" ry="11" fill={f.c} transform={`rotate(${r + f.seed * 13})`} />
          ))}
          <circle r="4" fill="#ffd23f" />
          <circle r="1.6" fill="#d7261e" />
        </svg>
      ))}
      <svg className="rv-pop absolute right-[30%] bottom-[8%]" width="90" height="90" viewBox="-120 -120 240 240" style={D(900)}>
        <path d={blobPath(71, 100)} fill="#ffd23f" opacity={0.12} />
      </svg>
    </>
  );
}

const MAP: Record<CategorySlug, () => React.ReactElement> = {
  paintings: Paintings,
  sketches: Sketches,
  woodwork: Woodwork,
  manga: Manga,
  sculpture: Sculpture,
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
