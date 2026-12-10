import { MonthNormals } from "@/lib/climate";
import { tempColor } from "@/lib/palette";
import { Precip, Temp } from "@/components/Units";

const W = 800;
const H = 330;
const PAD = { top: 34, right: 12, bottom: 30, left: 12 };
/** Share of the plot used by the temperature range; precipitation sits below. */
const TEMP_SHARE = 0.58;

/**
 * Each month's average range as a capsule coloured by the temperature scale,
 * above a band of monthly precipitation bars. Static SVG — the numbers are in
 * the markup, so it reads without JavaScript.
 */
export default function ClimateChart({
  months,
  labels,
  highlight,
  ariaLabel,
}: {
  months: MonthNormals[];
  labels: string[];
  highlight?: number;
  ariaLabel: string;
}) {
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const col = innerW / 12;
  const x = (i: number) => PAD.left + col * (i + 0.5);

  const tempH = innerH * TEMP_SHARE;
  const lo = Math.min(...months.map((m) => m.lo));
  const hi = Math.max(...months.map((m) => m.hi));
  const span = Math.max(8, hi - lo);
  const tMin = lo - span * 0.14;
  const tMax = hi + span * 0.14;
  const y = (t: number) => PAD.top + tempH * (1 - (t - tMin) / (tMax - tMin));

  const base = PAD.top + innerH;
  const bandH = innerH - tempH - 40;
  const pMax = Math.max(20, ...months.map((m) => m.p));
  const barH = (p: number) => (p / pMax) * bandH;
  const capW = Math.min(18, col * 0.34);

  return (
    <div className="scroller -mx-5 scroll-px-5 px-5 sm:mx-0 sm:px-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[600px]" role="img" aria-label={ariaLabel}>
        <defs>
          {months.map((m, i) => (
            <linearGradient key={i} id={`climate-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tempColor(m.hi)} />
              <stop offset="100%" stopColor={tempColor(m.lo)} />
            </linearGradient>
          ))}
        </defs>

        {highlight !== undefined && (
          <rect
            x={PAD.left + col * highlight + 3}
            y={PAD.top - 28}
            width={col - 6}
            height={innerH + 54}
            rx="12"
            className="fill-accent-soft"
          />
        )}

        <line x1={PAD.left} x2={W - PAD.right} y1={base} y2={base} className="stroke-line" />

        {months.map((m, i) => (
          <g key={`p${i}`}>
            <rect
              x={x(i) - col * 0.24}
              y={base - barH(m.p)}
              width={col * 0.48}
              height={Math.max(2, barH(m.p))}
              rx="4"
              className="fill-rain"
              opacity="0.35"
            />
            <text x={x(i)} y={base - barH(m.p) - 6} textAnchor="middle" className="fill-rain text-[11px] font-medium">
              <Precip mm={m.p} total bare />
            </text>
          </g>
        ))}

        {months.map((m, i) => (
          <g key={`t${i}`}>
            <rect
              x={x(i) - capW / 2}
              y={y(m.hi)}
              width={capW}
              height={Math.max(capW, y(m.lo) - y(m.hi))}
              rx={capW / 2}
              fill={`url(#climate-${i})`}
            />
            {/* The capsules' shape is unit-independent; only the labels follow °C/°F. */}
            <text x={x(i)} y={y(m.hi) - 8} textAnchor="middle" className="fill-ink text-[12px] font-semibold">
              <Temp c={m.hi} />
            </text>
            <text x={x(i)} y={y(m.lo) + 18} textAnchor="middle" className="fill-ink-3 text-[12px]">
              <Temp c={m.lo} />
            </text>
            <text
              x={x(i)}
              y={H - 8}
              textAnchor="middle"
              className={`text-[12px] ${i === highlight ? "fill-accent font-semibold" : "fill-ink-3"}`}
            >
              {labels[i]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
