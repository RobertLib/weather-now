"use client";

import { Heart, MapPin, Navigation2, RefreshCw, Share2 } from "lucide-react";
import { CurrentConditions, DailyPoint } from "@/types/weather";
import { SkyTheme } from "@/lib/conditions";
import { UnitSystem, compassIndex, convertSpeed, convertTemp, formatTemp, signed, speedUnit } from "@/lib/units";
import { formatDate, formatDuration, formatTime } from "@/lib/datetime";
import { formatChance, formatPercent } from "@/lib/format";
import { useI18n } from "@/i18n/client";
import { describe } from "@/i18n";
import WeatherIcon from "./WeatherIcon";
import SkyScene from "./SkyScene";

interface CurrentWeatherCardProps {
  name: string;
  countryName?: string;
  current: CurrentConditions;
  tz: string;
  today?: DailyPoint;
  /** For the next sunrise once today's sun has set. */
  tomorrow?: DailyPoint;
  theme: SkyTheme;
  units: UnitSystem;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onRefresh: () => void;
  onShare: () => void;
  lastUpdated: number;
  isRefreshing: boolean;
  /** Current time in ms, from `useNow`. */
  now: number;
}

/** The hero: where, what it's like now, and today's range, on a live sky. */
export default function CurrentWeatherCard({
  name,
  countryName,
  current,
  tz,
  today,
  tomorrow,
  theme,
  units,
  isFavorite,
  onToggleFavorite,
  onRefresh,
  onShare,
  lastUpdated,
  isRefreshing,
  now,
}: CurrentWeatherCardProps) {
  const { t, locale } = useI18n();
  const high = today ? today.tempMax : current.temp;
  const low = today ? today.tempMin : current.temp;
  const condition = describe(t, current.code);
  const temp = signed(Math.round(convertTemp(current.temp, units)));

  // The place's wall clock: the live minute once hydrated, the observation
  // time in server-rendered HTML (where there is no meaningful clock).
  const clock = now ? Math.floor(now / 1000) : current.time;

  // The next sun event: today's sunrise, then today's sunset, then tomorrow's
  // sunrise. During polar day or night there is none; show the day length.
  const sunEvent = [
    { label: t.common.sunrise, time: today?.sunrise },
    { label: t.common.sunset, time: today?.sunset },
    { label: t.common.sunrise, time: tomorrow?.sunrise },
  ].find((event): event is { label: string; time: number } => event.time != null && event.time > clock);

  return (
    <section
      className="animate-enter relative isolate overflow-hidden rounded-card text-white elev-2"
      aria-label={t.current.aria}
    >
      <SkyScene theme={theme} />

      <div className="relative flex min-h-[23rem] flex-col p-5 sm:min-h-[25rem] sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-lg font-semibold tracking-[-0.01em] sm:text-xl">
              <MapPin className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
              <span className="truncate">{name}</span>
            </h2>
            <p className="mt-0.5 text-sm text-white/75">
              {/* Phones skip the country: the page heading already names it. */}
              {countryName && <span className="hidden sm:inline">{countryName} · </span>}
              {/* Only the first letter: CSS `capitalize` would also raise the
                  Czech month ("10. Prosince"). */}
              <span>{upperFirst(formatDate(clock, tz, locale))}</span>
              {" · "}
              <span className="whitespace-nowrap">
                <span className="tabular">{formatTime(clock, tz, locale)}</span> {t.common.localTime}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* The label already says what a press does, so no aria-pressed
                (a screen reader would hear "Remove…, pressed"). */}
            <HeroButton
              label={isFavorite ? t.favorites.unsave : t.favorites.save}
              onClick={onToggleFavorite}
              active={isFavorite}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? "fill-rose-500 text-rose-500" : ""}`} aria-hidden="true" />
            </HeroButton>
            <HeroButton label={t.current.share} onClick={onShare}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </HeroButton>
            <HeroButton label={t.current.refresh} onClick={onRefresh}>
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            </HeroButton>
          </div>
        </div>

        {/* On phones the icon sits beside the number only, so the condition
            lines below get the card's full width; from sm up it spans them. */}
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 pt-8">
          <p className="leading-none font-extralight tracking-[-0.06em]">
            <span className="sr-only">{formatTemp(current.temp, units)}</span>
            <span className="flex items-start" aria-hidden="true">
              <span className="tabular text-[6rem] sm:text-[8.5rem]">{temp}</span>
              <span className="mt-2 text-[2.75rem] font-light sm:mt-3 sm:text-[3.75rem]">°</span>
            </span>
          </p>
          <WeatherIcon
            code={current.code}
            night={!current.isDay}
            className="-mr-2 mb-1 h-28 w-28 shrink-0 drop-shadow-[0_12px_24px_rgba(0,0,0,0.25)] sm:row-span-2 sm:-mr-1 sm:-mb-1 sm:h-44 sm:w-44"
            title={condition}
          />
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <p className="mt-2 text-xl font-medium tracking-[-0.01em] sm:text-2xl">{condition}</p>
            <p className="tabular mt-1 flex flex-wrap gap-x-2 text-sm text-white/80 sm:text-[15px]">
              <span className="whitespace-nowrap">
                {t.common.feelsLike} {formatTemp(current.feelsLike, units)}
              </span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {t.common.high} {formatTemp(high, units)}
              </span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {t.common.low} {formatTemp(low, units)}
              </span>
            </p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/20 pt-4 sm:grid-cols-4">
          <HeroStat label={t.common.wind}>
            <span className="inline-flex items-center gap-1.5">
              <Navigation2
                className="h-3.5 w-3.5 fill-current"
                style={{ transform: `rotate(${current.windDir + 180}deg)` }}
                aria-hidden="true"
              />
              {Math.round(convertSpeed(current.windSpeed, units))} {speedUnit(units)}
              <span className="text-white/70">{t.highlights.compass[compassIndex(current.windDir)]}</span>
            </span>
          </HeroStat>
          <HeroStat label={t.common.humidity}>{formatPercent(current.humidity, locale)}</HeroStat>
          <HeroStat label={t.common.rainChance}>
            {today?.pop == null ? "—" : formatChance(today.pop, locale)}
          </HeroStat>
          <HeroStat label={sunEvent?.label ?? t.common.daylight}>
            {sunEvent
              ? formatTime(sunEvent.time, tz, locale)
              : today
                ? formatDuration(today.daylight / 60)
                : "—"}
          </HeroStat>
        </dl>

        <p className="mt-4 text-xs text-white/65">{t.common.updatedAgo(relativeTime(t, lastUpdated, now || lastUpdated))}</p>
      </div>
    </section>
  );
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function relativeTime(t: ReturnType<typeof useI18n>["t"], from: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - from) / 1000));
  if (seconds < 45) return t.common.justNow;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t.common.minAgo(minutes);
  return t.common.hoursAgo(Math.round(minutes / 60));
}

function HeroButton({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  // A dark wash, not a white one: the buttons sit in the corner where the sky
  // is lightest (the glow), and white icons need 3:1 against it.
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 place-items-center rounded-full ring-1 backdrop-blur-md sm:h-10 sm:w-10 transition-all ring-inset focus-visible:outline-white active:scale-95 ${
        active ? "bg-white text-ink ring-white" : "bg-black/35 text-white ring-white/25 hover:bg-black/45"
      }`}
    >
      {children}
    </button>
  );
}

function HeroStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-xs text-white/70">{label}</dt>
      <dd className="tabular mt-0.5 truncate text-[15px] font-semibold">{children}</dd>
    </div>
  );
}
