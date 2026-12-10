const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A rounded scale with a marker: either one colour filling up to the value, or
 * a full-width gradient (`track`) that the marker sits on.
 */
export function ScaleBar({
  ratio,
  color,
  track,
  className = "",
}: {
  ratio: number;
  /** Fill colour up to the value. */
  color?: string;
  /** CSS background for the whole bar; the marker shows the value. */
  track?: string;
  className?: string;
}) {
  const r = clamp(ratio);
  return (
    <div className={`relative h-1.5 w-full rounded-full bg-subtle dark:bg-line ${className}`} aria-hidden="true">
      {track ? (
        <>
          <div className="absolute inset-0 rounded-full" style={{ background: track }} />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-surface bg-ink shadow-sm transition-[left] duration-700 ease-out"
            style={{ left: `${r * 100}%` }}
          />
        </>
      ) : (
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(r * 100, r > 0 ? 3 : 0)}%`, backgroundColor: color }}
        />
      )}
    </div>
  );
}

/** Circular progress ring. */
export function Ring({ ratio, color, size = 64 }: { ratio: number; color: string; size?: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="-rotate-90">
      <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="6" className="stroke-subtle dark:stroke-line" />
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        stroke={color}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamp(ratio))}
        style={{ transition: "stroke-dashoffset 700ms ease-out" }}
      />
    </svg>
  );
}

/**
 * Trig results can differ in the last bits between the server's JS engine and
 * the visitor's browser; rounding keeps the SSR markup and hydration identical.
 */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Wind dial — the arrow points the way the wind is blowing. */
export function Compass({ degrees, north = "N", size = 72 }: { degrees: number; north?: string; size?: number }) {
  return (
    <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true">
      <circle cx="36" cy="36" r="33" className="fill-subtle stroke-line dark:fill-transparent" strokeWidth="1" />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        const major = i % 9 === 0;
        const inner = major ? 26 : 28.5;
        return (
          <line
            key={i}
            x1={r2(36 + Math.sin(a) * inner)}
            y1={r2(36 - Math.cos(a) * inner)}
            x2={r2(36 + Math.sin(a) * 31)}
            y2={r2(36 - Math.cos(a) * 31)}
            strokeWidth={major ? 1.6 : 1}
            strokeLinecap="round"
            className={major ? "stroke-ink-3" : "stroke-line-strong"}
          />
        );
      })}
      <text x="36" y="20" textAnchor="middle" className="fill-ink-3 text-[8px] font-semibold">
        {north}
      </text>
      <g transform={`rotate(${degrees + 180} 36 36)`} style={{ transition: "transform 700ms ease-out" }}>
        <path d="M36 14 L41.5 38 L36 34.5 L30.5 38 Z" className="fill-accent" />
        <path d="M36 58 L33 40 L36 42 L39 40 Z" className="fill-line-strong" />
      </g>
      <circle cx="36" cy="36" r="3" className="fill-surface stroke-accent" strokeWidth="2" />
    </svg>
  );
}

/** A 240° arc with a marker, for readings that have a "normal" middle. */
export function Arc({ ratio, size = 72 }: { ratio: number; size?: number }) {
  const r = 28;
  const start = (-210 * Math.PI) / 180;
  const sweep = (240 * Math.PI) / 180;
  const at = (k: number): [number, number] => {
    const a = start + sweep * k;
    return [r2(36 + Math.cos(a) * r), r2(40 + Math.sin(a) * r)];
  };
  const [sx, sy] = at(0);
  const [ex, ey] = at(1);
  const [mx, my] = at(clamp(ratio));
  return (
    <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true">
      <path
        d={`M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}`}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className="stroke-subtle dark:stroke-line"
      />
      {Array.from({ length: 9 }, (_, i) => {
        const a = start + (sweep * i) / 8;
        return (
          <line
            key={i}
            x1={r2(36 + Math.cos(a) * 19)}
            y1={r2(40 + Math.sin(a) * 19)}
            x2={r2(36 + Math.cos(a) * 21.5)}
            y2={r2(40 + Math.sin(a) * 21.5)}
            strokeWidth="1.2"
            strokeLinecap="round"
            className="stroke-line-strong"
          />
        );
      })}
      <circle cx={mx} cy={my} r="6" className="fill-accent stroke-surface" strokeWidth="2.5" />
    </svg>
  );
}
