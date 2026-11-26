/*
  "Complementary surroundings" (proposal in BLUEPRINT §3.2).
  Takes an artwork's main colours and builds a soft paint-wash background
  for the section around it. Colours are kept faint so the art stays the star.
  Near-grey palettes (e.g. pencil sketches) automatically stay neutral.
*/

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 0 = grey, 1 = fully saturated */
function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

const POSITIONS = ["12% 20%", "88% 28%", "50% 108%"];

export function washFromPalette(palette: string[], strength = 0.42): string {
  const colours = palette.slice(0, 3).map(hexToRgb);
  const avgSat = colours.reduce((s, c) => s + saturation(c), 0) / Math.max(colours.length, 1);

  // Monochrome art (sketches, B&W manga): calm neutral paper, no colour cast.
  if (avgSat < 0.15) {
    return "radial-gradient(60% 70% at 50% 0%, rgb(255 255 255 / 0.7), transparent 70%), #ebe8e3";
  }

  const layers = colours.map(
    ([r, g, b], i) =>
      `radial-gradient(55% 70% at ${POSITIONS[i]}, rgb(${r} ${g} ${b} / ${strength}), transparent 66%)`,
  );
  return [...layers, "#f5efe6"].join(", ");
}
