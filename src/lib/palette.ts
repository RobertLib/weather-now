/**
 * The temperature colour scale: one hue per feel, from bitter cold (violet)
 * through mild (green) to scorching (magenta). It is the site's signature —
 * range bars, curves and city tiles all colour a temperature the same way, so
 * a glance at any of them reads alike.
 */
const STOPS: Array<[number, [number, number, number]]> = [
  [-25, [124, 96, 255]],
  [-12, [76, 120, 255]],
  [0, [52, 170, 245]],
  [8, [34, 196, 196]],
  [15, [86, 204, 120]],
  [21, [214, 200, 56]],
  [27, [255, 160, 48]],
  [33, [246, 96, 60]],
  [40, [214, 46, 104]],
];

const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** Colour of a temperature in °C, interpolated between the stops. */
export function tempColor(c: number): string {
  if (!Number.isFinite(c)) return "#94a3b8";
  const first = STOPS[0];
  const last = STOPS[STOPS.length - 1];
  if (c <= first[0]) return `#${first[1].map(hex).join("")}`;
  if (c >= last[0]) return `#${last[1].map(hex).join("")}`;
  const i = STOPS.findIndex(([t]) => t > c);
  const [t0, a] = STOPS[i - 1];
  const [t1, b] = STOPS[i];
  const k = (c - t0) / (t1 - t0);
  return `#${a.map((v, j) => hex(v + (b[j] - v) * k)).join("")}`;
}

/**
 * Colour stops (0–1) for a gradient covering `lo`…`hi` °C, with the scale's
 * own stops in between so a long range shows every hue it passes through.
 */
export function tempStops(lo: number, hi: number): Array<{ offset: number; color: string }> {
  if (!(hi > lo)) return [{ offset: 0, color: tempColor(lo) }, { offset: 1, color: tempColor(lo) }];
  const inner = STOPS.map(([t]) => t).filter((t) => t > lo && t < hi);
  return [lo, ...inner, hi].map((t) => ({ offset: (t - lo) / (hi - lo), color: tempColor(t) }));
}

/** CSS `linear-gradient` for a range bar from `lo` to `hi` °C. */
export function tempGradient(lo: number, hi: number, direction = "90deg"): string {
  const stops = tempStops(lo, hi).map((s) => `${s.color} ${(s.offset * 100).toFixed(1)}%`);
  return `linear-gradient(${direction}, ${stops.join(", ")})`;
}
