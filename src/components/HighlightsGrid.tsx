"use client";

import { Cloud, Droplets, Eye, Gauge, Minus, Sun, TrendingDown, TrendingUp, Wind } from "lucide-react";
import { CurrentConditions, HourlyPoint } from "@/types/weather";
import {
  UnitSystem,
  compassIndex,
  convertDistance,
  convertSpeed,
  distanceUnit,
  formatPressure,
  formatTemp,
  pressureUnit,
  speedUnit,
  windLevel,
} from "@/lib/units";
import { UV_COLORS, dewComfortLevel, dewPoint, pressureTrend, uvLevel } from "@/lib/meteo";
import { formatNumber } from "@/lib/format";
import { useI18n } from "@/i18n/client";
import { Arc, Compass, Ring, ScaleBar } from "./Gauges";

interface HighlightsGridProps {
  current: CurrentConditions;
  hourly: HourlyPoint[];
  units: UnitSystem;
  /** Today's peak UV, used when the sun is down. */
  uvMax: number | null;
}

/**
 * The UV bands (0–3, 3–6, 6–8, 8–11, 11+) on a 0–11 scale, each colour at the
 * middle of its band, so the marker sits on the colour of its own level.
 */
const UV_TRACK = `linear-gradient(90deg, ${UV_COLORS[0]} 0%, ${UV_COLORS[0]} 14%, ${UV_COLORS[1]} 41%, ${UV_COLORS[2]} 64%, ${UV_COLORS[3]} 86%, ${UV_COLORS[4]} 100%)`;
const HUMIDITY_COLOR = "#14b8a6";
const VISIBILITY_TRACK = "linear-gradient(90deg, #94a3b8 0%, #93c5fd 45%, #3b82f6 100%)";

export default function HighlightsGrid({ current, hourly, units, uvMax }: HighlightsGridProps) {
  const { t, locale } = useI18n();
  const h = t.highlights;
  const dp = dewPoint(current.temp, current.humidity);
  const trend = pressureTrend(current.pressure, hourly[3]?.pressure);
  const visibility = hourly[0]?.visibility ?? null;
  const visibilityKm = visibility === null ? null : visibility / 1000;
  const uvNow = hourly[0]?.uv ?? null;
  const uv = current.isDay ? uvNow : null;
  const uvShown = uv ?? uvMax ?? 0;
  const level = uvLevel(uvShown);
  const clouds = current.clouds;
  const gustsNote =
    current.windGust !== null && current.windGust > current.windSpeed * 1.3
      ? ` · ${t.common.gusts.toLowerCase()} ${Math.round(convertSpeed(current.windGust, units))} ${speedUnit(units)}`
      : "";

  const TrendIcon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Minus;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
      <Tile
        delay={0}
        icon={Droplets}
        title={t.common.humidity}
        value={current.humidity}
        unit="%"
        hint={h.dewPoint(formatTemp(dp, units), h.dewComfort[dewComfortLevel(dp)])}
        bottom={<ScaleBar ratio={current.humidity / 100} color={HUMIDITY_COLOR} />}
      />

      <Tile
        delay={1}
        icon={Wind}
        title={t.common.wind}
        value={Math.round(convertSpeed(current.windSpeed, units))}
        unit={speedUnit(units)}
        hint={`${h.compass[compassIndex(current.windDir)]} · ${h.windLevels[windLevel(current.windSpeed)]}${gustsNote}`}
        aside={<Compass degrees={current.windDir} north={h.compass[0]} />}
      />

      <Tile
        delay={2}
        icon={Gauge}
        title={h.pressure}
        value={formatPressure(current.pressure, units, locale)}
        unit={pressureUnit(units)}
        hint={
          <span className="inline-flex items-center gap-1">
            <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {h.trend[trend]}
          </span>
        }
        aside={<Arc ratio={(current.pressure - 970) / 80} />}
      />

      <Tile
        delay={3}
        icon={Eye}
        title={h.visibility}
        value={
          visibility === null
            ? "—"
            : formatNumber(convertDistance(visibility, units), locale, visibilityKm! >= 10 ? 0 : 1)
        }
        unit={visibility === null ? undefined : distanceUnit(units)}
        hint={
          visibilityKm === null
            ? undefined
            : h.visibilityLevels[visibilityKm >= 10 ? 3 : visibilityKm >= 4 ? 2 : visibilityKm >= 1 ? 1 : 0]
        }
        bottom={<ScaleBar ratio={(visibilityKm ?? 0) / 20} track={VISIBILITY_TRACK} />}
      />

      <Tile
        delay={4}
        icon={Cloud}
        title={h.clouds}
        value={clouds}
        unit="%"
        hint={h.cloudLevels[clouds < 15 ? 0 : clouds < 50 ? 1 : clouds < 85 ? 2 : 3]}
        aside={<Ring ratio={clouds / 100} color="#94a3b8" />}
      />

      <Tile
        delay={5}
        icon={Sun}
        title={t.common.uv}
        value={uv !== null ? Math.round(uv) : uvMax !== null ? Math.round(uvMax) : "—"}
        unit={uv !== null ? h.uvLevels[level] : uvMax !== null ? t.daily.uvMax : undefined}
        hint={uv !== null ? h.uvAdvice[level] : uvMax !== null ? h.belowHorizon : h.afterDark}
        bottom={<ScaleBar ratio={Math.min(1, uvShown / 11)} track={UV_TRACK} />}
      />
    </div>
  );
}

function Tile({
  icon: Icon,
  title,
  value,
  unit,
  hint,
  aside,
  bottom,
  delay,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  title: string;
  value: React.ReactNode;
  unit?: string;
  hint?: React.ReactNode;
  /** A dial beside the reading. */
  aside?: React.ReactNode;
  /** A scale under the reading. */
  bottom?: React.ReactNode;
  delay: number;
}) {
  return (
    <div className="card animate-enter flex min-h-44 flex-col p-4 sm:p-5" style={{ animationDelay: `${delay * 50}ms` }}>
      <h3 className="flex items-center gap-1.5 text-[13px] font-medium text-ink-3">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {title}
      </h3>
      <div className="mt-3 flex flex-1 items-start justify-between gap-2">
        <p className="tabular min-w-0 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] text-ink sm:text-[2rem]">
          {value}
          {unit && <span className="ml-1 text-sm font-medium tracking-normal text-ink-3">{unit}</span>}
        </p>
        {aside && <div className="-mt-1 -mr-1 shrink-0 max-sm:hidden">{aside}</div>}
      </div>
      {bottom && <div className="mt-4">{bottom}</div>}
      {hint && <p className="mt-3 text-[13px] leading-snug text-ink-2">{hint}</p>}
    </div>
  );
}
