/*
  Organic "paint blob" shapes for the opening and transitions.
  Deterministic (same seed → same shape) so the server and browser draw
  exactly the same SVG — no hydration mismatches.
*/

/** Returns an SVG path for a wobbly blob centred on 0,0 with radius ≈ r. */
export function blobPath(seed: number, r = 100, points = 14): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 1 + 0.17 * Math.sin(seed * 1.7 + i * 1.31) + 0.09 * Math.sin(seed * 3.1 + i * 2.87);
    pts.push([Math.cos(a) * r * wobble, Math.sin(a) * r * wobble]);
  }
  // Smooth closed curve through the points (Catmull-Rom → cubic Bézier)
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}
