import { blobPath } from "@/lib/blob";
import { Parallax } from "./Parallax";

/*
  PaintDrops — a few soft paint drops resting in the corners of a colourful
  section, drifting gently at different speeds as you scroll. Purely
  decorative: they sit BEHIND the content (z-index -1), so they can never
  cover text or artwork. Place inside a section that has a texture/wash
  class (which makes it position: relative).
*/

export interface Drop {
  /** position, e.g. { top: "8%", left: "3%" } */
  at: React.CSSProperties;
  size: number;
  color: string;
  seed: number;
  speed: number;
  opacity?: number;
}

export function PaintDrops({ drops }: { drops: Drop[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-[1] overflow-hidden">
      {drops.map((d) => (
        <div key={d.seed} className="absolute" style={d.at}>
          <Parallax speed={d.speed}>
            <svg width={d.size} height={d.size} viewBox="-120 -120 240 240" style={{ opacity: d.opacity ?? 0.5 }}>
              <path d={blobPath(d.seed, 100)} fill={d.color} />
            </svg>
          </Parallax>
        </div>
      ))}
    </div>
  );
}
