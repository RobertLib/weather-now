"use client";

import { Flower2, Leaf } from "lucide-react";
import { AirQuality, PollenType } from "@/types/weather";
import { AQI_COLORS, POLLEN_COLORS, UNRATED_COLOR, aqiLevel, pollenLevel, pollutantReadings } from "@/lib/air";
import { badgeStyle } from "@/lib/contrast";
import { formatNumber } from "@/lib/format";
import { useI18n } from "@/i18n/client";
import { ScaleBar } from "./Gauges";
import Card from "./Card";

interface AirQualityCardProps {
  air: AirQuality;
  delay?: number;
}

/**
 * The European AQI bands (0–20, 20–40 … 100+) as one track on a 0–100 scale,
 * each colour at the middle of its band so the marker sits on its own level's
 * colour; "extremely poor" (100+) is the far end.
 */
const AQI_TRACK = `linear-gradient(90deg, ${AQI_COLORS.map((c, i) => `${c} ${Math.min(100, i * 20 + 10)}%`).join(", ")})`;

export default function AirQualityCard({ air, delay }: AirQualityCardProps) {
  const { t, locale } = useI18n();
  if (air.europeanAqi === null) return null;

  const index = air.europeanAqi;
  const level = aqiLevel(index);
  const color = AQI_COLORS[level];
  const readings = pollutantReadings(air.pollutants);
  const pollen = (Object.entries(air.pollen) as Array<[PollenType, number]>)
    .map(([type, value]) => ({ type, value, level: pollenLevel(type, value) }))
    .filter((p) => p.level > 0)
    .sort((a, b) => b.level - a.level);

  return (
    <Card
      title={t.air.title}
      subtitle={t.air.subtitle}
      icon={<Leaf className="h-4 w-4" aria-hidden="true" />}
      delay={delay}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-2.5">
            <span className="tabular text-[2.5rem] leading-none font-semibold tracking-[-0.04em] text-ink">
              {Math.round(index)}
            </span>
            <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={badgeStyle(color)}>
              {t.air.levels[level]}
            </span>
          </p>
          <p className="mt-2 text-[13px] leading-snug text-ink-2">{t.air.advice[level]}</p>
        </div>
        {air.usAqi !== null && (
          <div className="shrink-0 rounded-xl bg-subtle px-3 py-2 text-right">
            <p className="text-[11px] text-ink-3">{t.air.usAqi}</p>
            <p className="tabular text-base font-semibold text-ink">{Math.round(air.usAqi)}</p>
          </div>
        )}
      </div>

      <ScaleBar ratio={Math.min(1, index / 100)} track={AQI_TRACK} className="mt-5" />

      {readings.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3.5">
          {readings.map((reading) => (
            // A <div> inside <dl> may only hold <dt>/<dd>, so the bar gets a
            // (hidden) <dd> of its own on the second grid row.
            <div key={reading.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2">
              <dt className="text-[13px] text-ink-2">{reading.label}</dt>
              <dd className="tabular text-[13px] font-semibold text-ink">
                {formatNumber(reading.value, locale, reading.value < 10 ? 1 : 0)}
                <span className="ml-1 text-[11px] font-normal text-ink-3">µg/m³</span>
              </dd>
              <dd className="col-span-2" aria-hidden="true">
                <ScaleBar
                  ratio={reading.ratio}
                  color={reading.level === null ? UNRATED_COLOR : AQI_COLORS[reading.level]}
                  className="mt-1.5 h-1!"
                />
              </dd>
            </div>
          ))}
        </dl>
      )}

      {pollen.length > 0 && (
        <div className="mt-6 border-t border-line pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
            <Flower2 className="h-4 w-4 text-ink-3" aria-hidden="true" />
            {t.air.pollen}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {pollen.map((p) => (
              <li key={p.type} className="inline-flex items-center gap-1.5 rounded-full bg-subtle py-1 pr-1 pl-2.5 text-xs text-ink">
                {t.air.pollenTypes[p.type]}
                <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={badgeStyle(POLLEN_COLORS[p.level])}>
                  {t.air.pollenLevels[p.level]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
