/*
  Real-world size of an artwork, in inches, read from its "dimensions" text
  ("24 × 30 in", "60 x 90 cm", "A3 panel", "14 in tall", "14 in diameter").
  Used by the "See it on your wall" preview to draw every piece to scale.
  Returns null when the text has no usable size.
*/

export interface RealSize {
  /** inches */
  w: number;
  /** inches */
  h: number;
  /** stands on furniture (sculpture, vases…) instead of hanging on the wall */
  standing: boolean;
}

const PAPER: Record<string, [number, number]> = {
  A5: [5.8, 8.3],
  A4: [8.3, 11.7],
  A3: [11.7, 16.5],
  A2: [16.5, 23.4],
  A1: [23.4, 33.1],
};

export function realSize(dimensions: string, img: { width: number; height: number }, category: string): RealSize | null {
  const d = dimensions.toLowerCase().replace(/(\d),(\d)/g, "$1.$2");
  const ratio = img.width / img.height;
  const unit = /\bmm\b/.test(d) ? 1 / 25.4 : /\bcm\b/.test(d) ? 1 / 2.54 : /\b(ft|feet)\b/.test(d) ? 12 : 1;
  const standing = category === "sculpture" || /\b(tall|high)\b/.test(d);

  const paper = d.match(/\ba([1-5])\b/);
  if (paper) {
    const [short, long] = PAPER[`A${paper[1]}`];
    return ratio > 1 ? { w: long, h: short, standing: false } : { w: short, h: long, standing: false };
  }

  const nums = [...d.matchAll(/\d+(?:\.\d+)?/g)].map((m) => parseFloat(m[0]) * unit).filter((n) => n > 0);
  if (nums.length >= 2) return { w: nums[0], h: nums[1], standing };
  if (nums.length === 1) {
    const n = nums[0];
    if (/diam/.test(d)) return { w: n, h: n, standing: false };
    if (/\b(wide|width)\b/.test(d)) return { w: n, h: n / ratio, standing };
    return { w: n * ratio, h: n, standing };
  }
  return null;
}

/** "24 × 30 in" style label from a real size (whole or half inches) */
export function formatInches(s: RealSize): string {
  const r = (n: number) => String(Math.round(n * 2) / 2);
  return `${r(s.w)} × ${r(s.h)} in`;
}
