"use client";

import { useId, useState } from "react";
import { HourlyPoint } from "@/types/weather";
import { UnitSystem, convertTemp, formatTemp, signed } from "@/lib/units";
import { tempColor, tempStops } from "@/lib/palette";
import { smoothPath } from "@/lib/chart";
import { formatChance } from "@/lib/format";
import { dayKey, formatHour, formatWeekday } from "@/lib/datetime";
import { useI18n } from "@/i18n/client";

const W = 800;
const H = 280;
const PAD = { top: 44, right: 20, bottom: 70, left: 20 };
const RAIN_BAND = 30;

interface TempChartProps {
  items: HourlyPoint[];
  tz: string;
  /** Hours between plotted points; the strip keeps every hour, the chart thins them. */
  step?: number;
  units: UnitSystem;
}

/**
 * Temperature curve coloured by the temperature scale, a "feels like" trace,
 * and rain-chance bars along the bottom. Hand-rolled SVG — no chart library.
 */
export default function TempChart({ items, tz, units, step: every = 2 }: TempChartProps) {
  const { t, locale } = useI18n();
  const uid = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);

  const points = items.filter((_, i) => i % every === 0).slice(0, 16);
  if (points.length < 2) return null;

  const temps = points.map((p) => convertTemp(p.temp, units));
  const feels = points.map((p) => convertTemp(p.feelsLike, units));
  const lo = Math.min(...temps, ...feels);
  const hi = Math.max(...temps, ...feels);
  const span = Math.max(4, hi - lo);
  const min = lo - span * 0.15;
  const max = hi + span * 0.15;

  const innerW = W - PAD.left - PAD.right;
  const plotBottom = H - PAD.bottom;
  const innerH = plotBottom - PAD.top;
  const x = (i: number) => PAD.left + (i * innerW) / (points.length - 1);
  const y = (v: number) => PAD.top + innerH * (1 - (v - min) / (max - min));
  const colW = innerW / (points.length - 1);

  const tempPts = temps.map((v, i) => [x(i), y(v)] as [number, number]);
  const tempPath = smoothPath(tempPts);
  const feelsPath = smoothPath(feels.map((v, i) => [x(i), y(v)] as [number, number]));
  const areaPath = `${tempPath} L ${x(points.length - 1)} ${plotBottom} L ${x(0)} ${plotBottom} Z`;

  // Gradient stops are in °C; the plot is in the visitor's units.
  const toC = (v: number) => (units === "metric" ? v : ((v - 32) * 5) / 9);
  const stops = [...tempStops(toC(min), toC(max))].reverse();
  const rainBase = H - 22 - 16;

  return (
    <div className="scroller -mx-5 scroll-px-5 px-5 sm:mx-0 sm:px-0">
      <div className="min-w-[600px]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={t.chart.aria(
            formatTemp(Math.min(...points.map((p) => p.temp)), units),
            formatTemp(Math.max(...points.map((p) => p.temp)), units),
            points.length * every
          )}
          // A finger "leaves" as soon as it lifts, which would hide the readout
          // right after a tap; on touch screens a tap picks a column and the
          // readout stays until the next tap.
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch") setActive(null);
          }}
        >
          <defs>
            <linearGradient id={`${uid}-line`} gradientUnits="userSpaceOnUse" x1="0" y1={PAD.top} x2="0" y2={plotBottom}>
              {stops.map((s) => (
                <stop key={s.offset} offset={1 - s.offset} stopColor={s.color} />
              ))}
            </linearGradient>
            <linearGradient id={`${uid}-area`} gradientUnits="userSpaceOnUse" x1="0" y1={PAD.top} x2="0" y2={plotBottom}>
              <stop offset="0%" stopColor={tempColor(toC(max))} stopOpacity="0.24" />
              <stop offset="100%" stopColor={tempColor(toC(min))} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Baselines */}
          {[0.25, 0.5, 0.75].map((k) => (
            <line
              key={k}
              x1={PAD.left}
              x2={W - PAD.right}
              y1={PAD.top + innerH * k}
              y2={PAD.top + innerH * k}
              strokeDasharray="2 6"
              className="stroke-line-strong"
              strokeLinecap="round"
            />
          ))}

          {/* Day boundaries */}
          {points.map((p, i) => {
            if (i === 0 || dayKey(p.time, tz) === dayKey(points[i - 1].time, tz)) return null;
            const bx = x(i) - colW / 2;
            return (
              <g key={`sep-${p.time}`}>
                <line x1={bx} y1={PAD.top - 26} x2={bx} y2={H - 8} className="stroke-line-strong" />
                <text x={bx + 8} y={PAD.top - 16} className="fill-accent text-[12px] font-semibold capitalize">
                  {formatWeekday(p.time, tz, locale, "short")}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill={`url(#${uid}-area)`} />
          <path d={feelsPath} fill="none" strokeWidth="1.75" strokeDasharray="1 6" strokeLinecap="round" className="stroke-ink-3" />
          <path d={tempPath} fill="none" stroke={`url(#${uid}-line)`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Rain chance */}
          {points.map((p, i) => {
            // No bar where the model gives no probability (unknown, not 0 %).
            if (p.pop === null) return null;
            const h = Math.max(2, p.pop * RAIN_BAND);
            const bw = Math.min(22, colW * 0.5);
            return (
              <rect
                key={`pop-${p.time}`}
                x={x(i) - bw / 2}
                y={rainBase - h}
                width={bw}
                height={h}
                rx="3"
                className="fill-rain"
                opacity={p.pop < 0.05 ? 0.15 : 0.3 + p.pop * 0.6}
              />
            );
          })}

          {points.map((p, i) => (
            <g key={p.time}>
              <circle
                cx={x(i)}
                cy={y(temps[i])}
                r={active === i ? 6 : 3.5}
                className="fill-surface"
                stroke={tempColor(p.temp)}
                strokeWidth="2.5"
                style={{ transition: "r 150ms ease-out" }}
              />
              <text
                x={x(i)}
                y={y(temps[i]) - 12}
                textAnchor="middle"
                className="fill-ink text-[13px] font-semibold"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {signed(Math.round(temps[i]))}°
              </text>
              <text x={x(i)} y={H - 22} textAnchor="middle" className="fill-ink-3 text-[12px]">
                {formatHour(p.time, tz, locale)}
              </text>
              <text
                x={x(i)}
                y={H - 4}
                textAnchor="middle"
                className={`text-[11px] font-semibold ${p.pop !== null && p.pop >= 0.15 ? "fill-rain" : "fill-transparent"}`}
              >
                {p.pop === null ? "" : formatChance(p.pop, locale)}
              </text>
              <rect
                x={x(i) - colW / 2}
                y={0}
                width={colW}
                height={H}
                fill="transparent"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
                style={{ cursor: "crosshair" }}
              />
            </g>
          ))}

          {/* Hover readout */}
          {active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} y1={PAD.top - 8} x2={x(active)} y2={rainBase} className="stroke-ink-3" strokeWidth="1" />
              <g transform={`translate(${Math.min(W - 168, Math.max(4, x(active) - 82))} 2)`}>
                <rect width="164" height="28" rx="14" className="fill-ink" />
                <text x="82" y="18.5" textAnchor="middle" className="fill-canvas text-[12px] font-semibold">
                  {formatHour(points[active].time, tz, locale)} · {signed(Math.round(temps[active]))}° · {t.chart.feels}{" "}
                  {signed(Math.round(feels[active]))}°
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-3">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-[3px] w-6 rounded-full"
            style={{ background: `linear-gradient(90deg, ${tempColor(2)}, ${tempColor(14)}, ${tempColor(26)})` }}
          />
          {t.chart.temperature}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-6 border-t-2 border-dotted border-ink-3" />
          {t.chart.feelsLike}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-rain/70" />
          {t.chart.pop}
        </span>
      </div>
    </div>
  );
}
