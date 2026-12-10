"use client";

import { useId } from "react";
import { Navigation2 } from "lucide-react";
import { HourlyPoint } from "@/types/weather";
import { UnitSystem, convertSpeed, convertTemp, formatTemp, signed, speedUnit } from "@/lib/units";
import { tempColor, tempStops } from "@/lib/palette";
import { dayKey, formatHour, formatWeekday } from "@/lib/datetime";
import { useI18n } from "@/i18n/client";
import { describe } from "@/i18n";
import { smoothPath } from "@/lib/chart";
import { formatPercent } from "@/lib/format";
import WeatherIcon from "./WeatherIcon";

interface HourlyForecastProps {
  items: HourlyPoint[];
  tz: string;
  units: UnitSystem;
  /** Current time in ms, from `useNow`. */
  now: number;
}

/** Column width and the band the temperature curve is drawn in, in px. */
const COL = 64;
const CURVE_H = 84;
const CURVE_PAD_TOP = 24;
const CURVE_PAD_BOTTOM = 10;

/**
 * The next hours as columns — time, sky, temperature, rain, wind — with the
 * temperature drawn as one continuous curve across them, coloured by the
 * temperature scale.
 */
export default function HourlyForecast({ items, tz, units, now }: HourlyForecastProps) {
  const { t, locale } = useI18n();
  const uid = useId().replace(/:/g, "");
  if (!items.length) return null;

  // Only call the first slot "Now" when it really is the current hour.
  const firstIsNow = now > 0 && now / 1000 - items[0].time < 3600 && now / 1000 >= items[0].time;

  const temps = items.map((h) => h.temp);
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const span = Math.max(3, hi - lo);
  const mid = (lo + hi) / 2;
  const min = mid - span / 2;
  const max = mid + span / 2;
  const width = items.length * COL;
  const x = (i: number) => i * COL + COL / 2;
  const y = (c: number) => CURVE_PAD_TOP + (1 - (c - min) / (max - min)) * (CURVE_H - CURVE_PAD_TOP - CURVE_PAD_BOTTOM);
  const points = items.map((h, i) => [x(i), y(h.temp)] as [number, number]);
  const line = smoothPath(points);
  const area = `${line} L ${x(items.length - 1)} ${CURVE_H} L ${x(0)} ${CURVE_H} Z`;
  // Vertical gradient: the colour of each height is the temperature drawn there.
  const stops = tempStops(min, max);

  return (
    <div className="scroller -mx-5 scroll-px-5 px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6">
      <div className="relative" style={{ width }}>
        <ol className="flex">
          {items.map((item, index) => {
            const newDay = index > 0 && dayKey(item.time, tz) !== dayKey(items[index - 1].time, tz);
            const pop = item.pop === null ? null : Math.round(item.pop * 100);
            const label = index === 0 && firstIsNow ? t.common.now : formatHour(item.time, tz, locale);
            return (
              <li
                key={item.time}
                className={`flex shrink-0 flex-col items-center text-center ${newDay ? "border-l border-dashed border-line-strong" : ""}`}
                style={{ width: COL }}
              >
                <span
                  className={`tabular h-5 text-[13px] leading-5 font-medium ${
                    index === 0 && firstIsNow ? "text-ink" : newDay ? "text-accent" : "text-ink-3"
                  }`}
                >
                  {newDay ? <span className="capitalize">{formatWeekday(item.time, tz, locale, "short")}</span> : label}
                </span>
                <WeatherIcon
                  code={item.code}
                  night={!item.isDay}
                  className="mt-2 h-9 w-9"
                  animated={index < 3}
                  title={describe(t, item.code)}
                />
                {/* The curve band; the SVG overlay draws in it. */}
                <span className="sr-only">
                  {label}: {formatTemp(item.temp, units)}
                  {pop !== null ? `, ${t.common.rainChance} ${formatPercent(pop, locale)}` : ""}
                </span>
                <span aria-hidden="true" style={{ height: CURVE_H }} className="block w-full" />
                <span
                  className={`tabular mt-1 flex h-5 items-center gap-1 text-xs font-medium ${
                    pop !== null && pop >= 30 ? "text-rain" : "text-ink-3"
                  }`}
                  aria-hidden="true"
                >
                  <span className="relative block h-3.5 w-1 overflow-hidden rounded-full bg-subtle">
                    <span
                      className="absolute inset-x-0 bottom-0 rounded-full bg-rain"
                      style={{ height: `${pop ?? 0}%`, opacity: 0.35 + (pop ?? 0) / 150 }}
                    />
                  </span>
                  {pop === null ? "—" : formatPercent(pop, locale)}
                </span>
                <span className="tabular mt-1 flex items-center gap-1 text-[11px] text-ink-3" aria-hidden="true">
                  <Navigation2
                    className="h-3 w-3 fill-current"
                    style={{ transform: `rotate(${item.windDir + 180}deg)` }}
                  />
                  {Math.round(convertSpeed(item.windSpeed, units))}
                  <span className="text-[10px]">{speedUnit(units)}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <svg
          width={width}
          height={CURVE_H}
          viewBox={`0 0 ${width} ${CURVE_H}`}
          className="pointer-events-none absolute left-0 overflow-visible"
          style={{ top: 20 + 8 + 36 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`${uid}-line`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1={y(max)}
              x2="0"
              y2={y(min)}
            >
              {/* Top of the band is the warmest end; stops must ascend. */}
              {[...stops].reverse().map((s) => (
                <stop key={s.offset} offset={1 - s.offset} stopColor={s.color} />
              ))}
            </linearGradient>
            <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tempColor(mid)} stopOpacity="0.22" />
              <stop offset="100%" stopColor={tempColor(mid)} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${uid}-area)`} />
          <path d={line} fill="none" stroke={`url(#${uid}-line)`} strokeWidth="2.5" strokeLinecap="round" />
          {items.map((item, i) => (
            <g key={item.time}>
              <circle
                cx={points[i][0]}
                cy={points[i][1]}
                r={i === 0 ? 4 : 2.75}
                className="fill-surface"
                stroke={tempColor(item.temp)}
                strokeWidth={i === 0 ? 2.5 : 2}
              />
              <text
                x={points[i][0]}
                y={points[i][1] - 10}
                textAnchor="middle"
                className="fill-ink text-[13px] font-semibold"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {signed(Math.round(convertTemp(item.temp, units)))}°
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
