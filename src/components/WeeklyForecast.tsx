"use client";

import { useState } from "react";
import { ChevronDown, CloudRain, Droplets, Sun, Sunrise, Sunset, Timer, Wind } from "lucide-react";
import { DailyPoint, HourlyPoint } from "@/types/weather";
import { UnitSystem, compassIndex, convertSpeed, formatPrecip, formatTemp, speedUnit } from "@/lib/units";
import { formatChance } from "@/lib/format";
import { tempColor, tempGradient } from "@/lib/palette";
import { dayKey, formatDayMonth, formatDuration, formatHour, formatTime, formatWeekday } from "@/lib/datetime";
import { isThreeHourSlot } from "@/lib/openmeteo";
import { useI18n } from "@/i18n/client";
import { describe } from "@/i18n";
import WeatherIcon from "./WeatherIcon";

interface WeeklyForecastProps {
  days: DailyPoint[];
  hourly: HourlyPoint[];
  tz: string;
  units: UnitSystem;
  /** Current temperature, marked on today's range bar. */
  nowTemp?: number;
}

/**
 * Day rows with a range bar per day, all on one shared scale so the eye sees
 * warm and cold spells at once. A row opens into that day's details.
 */
export default function WeeklyForecast({ days, hourly, tz, units, nowTemp }: WeeklyForecastProps) {
  const { t, locale } = useI18n();
  const [expanded, setExpanded] = useState<string | null>(null);

  const weekMin = Math.min(...days.map((d) => d.tempMin));
  const weekMax = Math.max(...days.map((d) => d.tempMax));
  const weekSpan = Math.max(1, weekMax - weekMin);
  const pos = (c: number) => ((c - weekMin) / weekSpan) * 100;

  return (
    <ul className="-mx-2 divide-y divide-line">
      {days.map((day, index) => {
        const isOpen = expanded === day.date;
        const condition = describe(t, day.code);
        const pop = day.pop === null ? null : Math.round(day.pop * 100);
        const popLabel = day.pop === null ? "—" : formatChance(day.pop, locale);
        const left = pos(day.tempMin);
        const width = Math.max(4, pos(day.tempMax) - left);
        const hours = isOpen
          ? hourly.filter((h) => dayKey(h.time, tz) === day.date && isThreeHourSlot(h.time, tz))
          : [];
        const panelId = `day-${day.date}`;

        return (
          <li key={day.date}>
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : day.date)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="grid w-full grid-cols-[4.75rem_2.75rem_minmax(0,1fr)_1rem] items-center gap-x-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-subtle sm:grid-cols-[6.5rem_2.75rem_minmax(0,1fr)_minmax(9rem,15rem)_1rem] sm:gap-x-4"
            >
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-ink capitalize">
                  {index === 0
                    ? t.common.today
                    : index === 1
                      ? t.common.tomorrow
                      : formatWeekday(day.time, tz, locale, "short")}
                </span>
                <span className="block text-xs text-ink-3">{formatDayMonth(day.time, tz, locale)}</span>
              </span>

              <span className="flex flex-col items-center">
                <WeatherIcon code={day.code} className="h-9 w-9" animated={false} title={condition} />
                <span
                  className={`tabular -mt-0.5 h-4 text-[11px] leading-4 font-semibold ${
                    pop !== null && pop >= 20 ? "text-rain" : "text-transparent"
                  }`}
                >
                  {pop !== null && pop >= 20 ? popLabel : "·"}
                </span>
              </span>

              <span className="hidden min-w-0 sm:block">
                <span className="block truncate text-sm text-ink-2">{condition}</span>
                <span className="tabular mt-0.5 flex items-center gap-3 text-xs text-ink-3">
                  <span className="inline-flex items-center gap-1">
                    <Wind className="h-3 w-3" aria-hidden="true" />
                    {Math.round(convertSpeed(day.windMax, units))} {speedUnit(units)}
                  </span>
                  {day.precipitation >= 0.1 && (
                    <span className="inline-flex items-center gap-1">
                      <CloudRain className="h-3 w-3" aria-hidden="true" />
                      {formatPrecip(day.precipitation, units, locale)}
                    </span>
                  )}
                </span>
              </span>

              {/* Range within the period */}
              <span className="col-start-3 flex items-center gap-2.5 sm:col-start-auto">
                <span className="tabular w-9 shrink-0 text-right text-sm text-ink-3">
                  {formatTemp(day.tempMin, units)}
                </span>
                <span className="relative h-1.5 flex-1 rounded-full bg-subtle dark:bg-line">
                  <span
                    className="absolute inset-y-0 rounded-full"
                    style={{ left: `${left}%`, width: `${width}%`, background: tempGradient(day.tempMin, day.tempMax) }}
                  />
                  {index === 0 && nowTemp !== undefined && (
                    <span
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                      style={{
                        left: `${Math.min(100, Math.max(0, pos(nowTemp)))}%`,
                        backgroundColor: tempColor(nowTemp),
                      }}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="tabular w-9 shrink-0 text-sm font-semibold text-ink">
                  {formatTemp(day.tempMax, units)}
                </span>
              </span>

              <ChevronDown
                className={`h-4 w-4 shrink-0 text-ink-3 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {/* Always in the DOM (hidden while closed), so `aria-controls` above
                points at an element that exists. */}
            <div id={panelId} hidden={!isOpen} className="animate-enter px-2 pt-1 pb-4">
              {isOpen && (
                <>
                  <p className="mb-3 text-sm text-ink-2 sm:hidden">{condition}</p>
                  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line sm:grid-cols-4">
                    <MiniStat
                      icon={<CloudRain className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.precipitation}
                      value={formatPrecip(day.precipitation, units, locale)}
                    />
                    <MiniStat
                      icon={<Droplets className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.rainChance}
                      value={popLabel}
                    />
                    <MiniStat
                      icon={<Wind className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.daily.maxWind}
                      value={`${Math.round(convertSpeed(day.windMax, units))} ${speedUnit(units)} ${t.highlights.compass[compassIndex(day.windDir)]}`}
                    />
                    <MiniStat
                      icon={<Sun className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.daily.uvMax}
                      value={day.uvMax === null ? "—" : String(Math.round(day.uvMax))}
                    />
                    <MiniStat
                      icon={<Sunrise className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.sunrise}
                      value={day.sunrise === null ? "—" : formatTime(day.sunrise, tz, locale)}
                    />
                    <MiniStat
                      icon={<Sunset className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.sunset}
                      value={day.sunset === null ? "—" : formatTime(day.sunset, tz, locale)}
                    />
                    <MiniStat
                      icon={<Timer className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.daylight}
                      value={formatDuration(day.daylight / 60)}
                    />
                    <MiniStat
                      icon={<Sun className="h-3.5 w-3.5" aria-hidden="true" />}
                      label={t.common.sunshine}
                      value={day.sunshine === null ? "—" : formatDuration(day.sunshine / 60)}
                    />
                  </dl>

                  {hours.length > 0 && (
                    <ol className="scroller mt-3 flex gap-2">
                      {hours.map((item) => (
                        <li
                          key={item.time}
                          className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-subtle px-1 py-2 text-center"
                        >
                          <span className="tabular text-xs text-ink-3">{formatHour(item.time, tz, locale)}</span>
                          <WeatherIcon
                            code={item.code}
                            night={!item.isDay}
                            className="my-1 h-8 w-8"
                            animated={false}
                            title={describe(t, item.code)}
                          />
                          <span className="tabular text-sm font-semibold text-ink">{formatTemp(item.temp, units)}</span>
                          <span className="tabular text-[11px] text-rain">
                            {item.pop === null ? "—" : formatChance(item.pop, locale)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="bg-surface px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs text-ink-3">
        {icon}
        {label}
      </dt>
      <dd className="tabular mt-0.5 text-sm font-semibold text-ink">{value}</dd>
    </div>
  );
}
