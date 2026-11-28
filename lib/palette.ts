"use client";

/*
  Picks the main colours of a photo (in the browser), for the soft page tint
  on the artwork page (washFromPalette). Samples a tiny copy of the image,
  groups similar colours, and returns up to 3 distinct ones, skipping
  near-white and near-black (usually wall or background).
*/
export async function extractPalette(
  src: string,
  count = 3,
): Promise<string[]> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const buckets = new Map<
    string,
    { r: number; g: number; b: number; n: number }
  >();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const light = (r + g + b) / 3;
    if (light > 238 || light < 18) continue;
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const s = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    s.r += r;
    s.g += g;
    s.b += b;
    s.n += 1;
    buckets.set(key, s);
  }
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  const ranked = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .map((s) => [s.r / s.n, s.g / s.n, s.b / s.n]);
  const picked: number[][] = [];
  for (const c of ranked) {
    if (
      picked.every(
        (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 60,
      )
    )
      picked.push(c);
    if (picked.length === count) break;
  }
  return picked.map(([r, g, b]) => `#${hex(r)}${hex(g)}${hex(b)}`);
}
