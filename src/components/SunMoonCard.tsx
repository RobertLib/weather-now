"use client";

import { useId } from "react";
import { Sunrise, Sunset } from "lucide-react";
import { DaylightInfo, moonPhase } from "@/lib/astro";
import { formatDuration, formatTime } from "@/lib/datetime";
import { useI18n } from "@/i18n/client";
import Card from "./Card";

interface SunMoonCardProps {
  /** Null during polar day or night. */
  sunrise: number | null;
  sunset: number | null;
  /** Unix seconds used for the moon phase. */
  time: number;
  tz: string;
  daylight: DaylightInfo;
  /** South of the equator the moon is seen mirrored: it waxes from the left. */
  southern?: boolean;
  delay?: number;
}

export default function SunMoonCard({ sunrise, sunset, time, tz, daylight, southern = false, delay }: SunMoonCardProps) {
  const { t, locale } = useI18n();
  const moon = moonPhase(time);

  return (
    <Card
      title={t.sun.title}
      subtitle={t.sun.subtitle(formatDuration(daylight.lengthMinutes))}
      icon={<Sunrise className="h-4 w-4" aria-hidden="true" />}
      delay={delay}
      className="flex flex-col"
    >
      <SunArc daylight={daylight} />

      <div className="-mt-1 flex items-end justify-between">
        <SunTime icon={<Sunrise className="h-4 w-4 text-sun" aria-hidden="true" />} label={t.common.sunrise}>
          {sunrise === null ? "—" : formatTime(sunrise, tz, locale)}
        </SunTime>
        <p className="pb-1 text-center text-[13px] text-ink-3">
          {daylight.polar !== null || daylight.nextEvent === null || daylight.minutesToNextEvent === null ? (
            t.sun.polar[daylight.polar ?? "night"]
          ) : (
            <>
              {t.sun.next(daylight.nextEvent)}{" "}
              <span className="tabular font-semibold text-ink">{formatDuration(daylight.minutesToNextEvent)}</span>
            </>
          )}
        </p>
        <SunTime icon={<Sunset className="h-4 w-4 text-orange-500" aria-hidden="true" />} label={t.common.sunset} end>
          {sunset === null ? "—" : formatTime(sunset, tz, locale)}
        </SunTime>
      </div>

      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-subtle p-4">
        <MoonDisc fraction={moon.fraction} southern={southern} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink">{t.sun.moonPhases[moon.phase]}</p>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {t.sun.illuminated(Math.round(moon.illumination * 100))} ·{" "}
            {moon.daysToFull === 0 ? t.sun.fullTonight : t.sun.fullIn(moon.daysToFull)}
          </p>
        </div>
      </div>
    </Card>
  );
}

function SunTime({
  icon,
  label,
  children,
  end = false,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  end?: boolean;
}) {
  return (
    <div className={end ? "text-right" : ""}>
      <p className={`flex items-center gap-1.5 text-xs text-ink-3 ${end ? "justify-end" : ""}`}>
        {icon}
        {label}
      </p>
      <p className="tabular mt-0.5 text-lg font-semibold tracking-tight text-ink">{children}</p>
    </div>
  );
}

function SunArc({ daylight }: { daylight: DaylightInfo }) {
  const uid = useId().replace(/:/g, "");
  const w = 300;
  const h = 118;
  const r = 128;
  const cx = w / 2;
  const cy = h + 34;
  const horizon = h - 8;
  // The path is a circle segment cut by the horizon line.
  const half = Math.sqrt(r * r - (cy - horizon) ** 2);
  const x0 = cx - half;
  const x1 = cx + half;
  const p = Math.min(1, Math.max(0, daylight.progress));
  const sx = x0 + (x1 - x0) * p;
  const sy = cy - Math.sqrt(Math.max(0, r * r - (sx - cx) ** 2));
  const arc = `M ${x0} ${horizon} A ${r} ${r} 0 0 1 ${x1} ${horizon}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto block w-full max-w-md" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${uid}-done`}>
          <rect x="0" y="0" width={sx} height={h} />
        </clipPath>
      </defs>
      <path d={arc} fill="none" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" className="stroke-line-strong" />
      {daylight.isDay && (
        <g clipPath={`url(#${uid}-done)`}>
          <path d={`${arc} Z`} fill={`url(#${uid}-fill)`} />
          <path d={arc} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      <line x1="8" y1={horizon} x2={w - 8} y2={horizon} strokeWidth="1" className="stroke-line-strong" />
      {daylight.isDay ? (
        <g>
          <circle cx={sx} cy={sy} r="14" fill="#fbbf24" opacity="0.22" />
          <circle cx={sx} cy={sy} r="7.5" fill="#f59e0b" className="stroke-surface" strokeWidth="2.5" />
        </g>
      ) : (
        <circle
          cx={p >= 1 ? x1 : x0}
          cy={horizon}
          r="5"
          className="fill-line-strong stroke-surface"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

function MoonDisc({ fraction, southern }: { fraction: number; southern: boolean }) {
  const uid = useId().replace(/:/g, "");
  const r = 20;
  const cx = 24;
  const cy = 24;

  /**
   * The lit area is a semicircle on the illuminated limb closed off by a
   * half-ellipse terminator. Its x-radius shrinks to 0 at the quarters and
   * grows back to r at new/full moon, where it either cancels the semicircle
   * (new) or completes the disc (full).
   */
  const cosPhase = Math.cos(2 * Math.PI * fraction);
  // Rounded so the server and browser print the same path (trig may differ in the last bits).
  const rx = Math.round(Math.abs(cosPhase) * r * 100) / 100;
  const waxing = fraction < 0.5;
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = waxing ? (cosPhase > 0 ? 0 : 1) : cosPhase > 0 ? 1 : 0;

  const litPath =
    `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r}` +
    ` A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;

  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-lit`} cx="0.4" cy="0.35">
          <stop offset="0%" stopColor="#fdfcff" />
          <stop offset="100%" stopColor="#c9c4e8" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="#2a2f45" />
      {/* Drawn as seen from the northern hemisphere, mirrored for the southern. */}
      <path
        d={litPath}
        fill={`url(#${uid}-lit)`}
        transform={southern ? `matrix(-1 0 0 1 ${2 * cx} 0)` : undefined}
      />
    </svg>
  );
}
