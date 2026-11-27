import type { CategorySlug } from "@/lib/types";

/*
  SweepMotif — the studio's signature drawn on the page-transition sheet
  when you enter that studio (TransitionProvider animates it):
    explore   → six brushstrokes, one in each studio's colour
    paintings → brushstrokes paint across        (.js-sweep-draw)
    sketches  → pencil hatching draws in         (.js-sweep-draw)
    manga     → speed lines burst outward        (.js-sweep-pop)
    sculpture → a spotlight beam falls           (.js-sweep-fade)
    truck-art → truck-art flowers bloom          (.js-sweep-pop)
    crafts    → a running stitch sews across     (.js-sweep-draw, in a mask)
  Decorative only; it never appears over artwork (the sheet covers the
  whole screen while it plays).
*/

function Draw({ d, color, width, opacity }: { d: string; color: string; width: number; opacity: number }) {
  return (
    <path
      className="js-sweep-draw"
      d={d}
      pathLength={1}
      fill="none"
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray="1 2"
      strokeDashoffset={1.02}
    />
  );
}

export function SweepMotif({ studio }: { studio: CategorySlug | "explore" }) {
  switch (studio) {
    // Explore covers every studio: one brushstroke in each studio's colour
    case "explore":
      return (
        <svg className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          <Draw d="M-40 70 C 260 20, 600 130, 1040 60" color="#e9a23b" width={46} opacity={0.55} />
          <Draw d="M-40 160 C 300 110, 640 210, 1040 150" color="#d4607a" width={40} opacity={0.45} />
          <Draw d="M-40 250 C 320 210, 660 300, 1040 240" color="#1e8c8a" width={34} opacity={0.35} />
          <Draw d="M-40 360 C 280 320, 640 410, 1040 350" color="#24306a" width={34} opacity={0.3} />
          <Draw d="M-40 450 C 300 410, 660 500, 1040 440" color="#93b37c" width={40} opacity={0.45} />
          <Draw d="M-40 540 C 260 500, 620 590, 1040 530" color="#b8612f" width={46} opacity={0.45} />
        </svg>
      );
    case "paintings":
      return (
        <svg className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          <Draw d="M-40 140 C 260 60, 560 220, 1040 110" color="#e9a23b" width={80} opacity={0.4} />
          <Draw d="M-40 470 C 300 400, 640 560, 1040 450" color="#d4607a" width={70} opacity={0.32} />
          <Draw d="M-40 300 C 320 260, 700 360, 1040 290" color="#1e8c8a" width={40} opacity={0.22} />
        </svg>
      );
    case "sketches":
      return (
        <svg className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          {Array.from({ length: 14 }, (_, i) => (
            <Draw key={i} d={`M${60 + i * 66} 600 L${210 + i * 66} 0`} color="#1a1a1a" width={1.6} opacity={0.18} />
          ))}
        </svg>
      );
    case "manga":
      return (
        <svg className="js-sweep-pop absolute top-1/2 left-1/2 size-[160vmax] -translate-x-1/2 -translate-y-1/2" viewBox="-500 -500 1000 1000">
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={(Math.cos(a) * 90).toFixed(1)}
                y1={(Math.sin(a) * 90).toFixed(1)}
                x2={(Math.cos(a) * 500).toFixed(1)}
                y2={(Math.sin(a) * 500).toFixed(1)}
                stroke="#0b0b0b"
                strokeOpacity={i % 3 === 0 ? 0.18 : 0.08}
                strokeWidth={i % 3 === 0 ? 3 : 1.5}
              />
            );
          })}
        </svg>
      );
    case "sculpture":
      return (
        <div
          className="js-sweep-fade absolute inset-y-0 left-1/2 w-[60vw] -translate-x-1/2 origin-top"
          style={{
            background: "radial-gradient(50% 80% at 50% 0%, rgb(255 248 236 / 0.6), transparent 75%)",
            clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)",
          }}
        />
      );
    case "truck-art":
      return (
        <div className="absolute inset-0">
          {[
            { l: "18%", t: "22%", s: 70, c: "#ff5c93" },
            { l: "78%", t: "18%", s: 54, c: "#ffd23f" },
            { l: "82%", t: "72%", s: 80, c: "#ff5c93" },
            { l: "14%", t: "74%", s: 50, c: "#1fb5ad" },
            { l: "50%", t: "84%", s: 40, c: "#f07b2c" },
          ].map((f, i) => (
            <svg
              key={i}
              className="js-sweep-pop absolute"
              width={f.s}
              height={f.s}
              viewBox="-14 -14 28 28"
              style={{ left: f.l, top: f.t }}
            >
              {[0, 60, 120].map((r) => (
                <ellipse key={r} rx="4" ry="11" fill={f.c} transform={`rotate(${r + i * 17})`} />
              ))}
              <circle r="4" fill="#ffd23f" />
              <circle r="1.6" fill="#d7261e" />
            </svg>
          ))}
        </div>
      );
    case "crafts":
      return (
        <svg className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          <defs>
            {SWEEP_STITCHES.map((t) => (
              <mask key={t.id} id={t.id} maskUnits="userSpaceOnUse" x="-60" y="0" width="1120" height="600">
                <Draw d={t.d} color="#fff" width={16} opacity={1} />
              </mask>
            ))}
          </defs>
          {SWEEP_STITCHES.map((t) => (
            <path
              key={t.id}
              d={t.d}
              mask={`url(#${t.id})`}
              fill="none"
              stroke={t.c}
              strokeOpacity={0.45}
              strokeWidth={3.5}
              strokeDasharray="16 11"
              strokeLinecap="round"
            />
          ))}
        </svg>
      );
  }
}

const SWEEP_STITCHES = [
  { id: "sw-a", d: "M-40 170 C 220 110, 460 240, 700 160 S 940 120, 1040 180", c: "#34437e" },
  { id: "sw-b", d: "M-40 440 C 240 500, 500 380, 740 450 S 960 500, 1040 430", c: "#b5532f" },
];
