/**
 * Catmull-Rom → cubic Bézier through the points, so a curve stays smooth
 * without overshooting much between readings.
 */
export function smoothPath(pts: Array<[number, number]>, tension = 0.18): string {
  if (pts.length === 0) return "";
  // One point is still a valid path start, so callers can append "L …" to it.
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C ${p1[0] + (p2[0] - p0[0]) * tension} ${p1[1] + (p2[1] - p0[1]) * tension}, ${
      p2[0] - (p3[0] - p1[0]) * tension
    } ${p2[1] - (p3[1] - p1[1]) * tension}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** "Nice" round steps for an axis covering `lo`…`hi`. */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  const span = Math.max(1, hi - lo);
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.ceil(lo / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}
