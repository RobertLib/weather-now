"use client";

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import { AirQuality, Forecast, PlaceRef } from "@/types/weather";
import { WeatherApiError, fetchAirQuality, fetchForecast, upcomingDays, upcomingHours } from "@/lib/openmeteo";
import { DEFAULT_THEME, themeForCode } from "@/lib/conditions";
import { formatSpeed, formatTemp, formatTempDelta } from "@/lib/units";
import { daylightInfo } from "@/lib/astro";
import { formatHour } from "@/lib/datetime";
import { activityScores, buildInsights } from "@/lib/insights";
import { viewPathFrom } from "@/lib/routes";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import { useUnits } from "@/hooks/useUnits";
import { useI18n } from "@/i18n/client";
import { Dictionary, describe } from "@/i18n";
import CurrentWeatherCard from "./CurrentWeatherCard";
import HighlightsGrid from "./HighlightsGrid";
import HourlyForecast from "./HourlyForecast";
import WeeklyForecast from "./WeeklyForecast";
import SunMoonCard from "./SunMoonCard";
import AirQualityCard from "./AirQualityCard";
import InsightsCard from "./InsightsCard";
import ActivityCard from "./ActivityCard";
import WeatherSkeleton from "./WeatherSkeleton";
import ErrorMessage from "./ErrorMessage";
import Card from "./Card";
import { favoriteId } from "@/lib/favorites";
import { MAX_FAVORITES, useFavorites } from "./FavoritesBar";

const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
/** Server-rendered data older than this is refreshed right after hydration. */
const STALE_AFTER_MS = 15 * 60 * 1000;

export const LAST_PLACE_KEY = "weathernow:last";

function errorMessage(t: Dictionary, error: unknown): string {
  if (error instanceof WeatherApiError && error.status === 429) return t.errors.rateLimited;
  if (typeof navigator !== "undefined" && !navigator.onLine) return t.errors.offline;
  return t.errors.generic;
}

interface WeatherDashboardProps {
  place: PlaceRef;
  initialForecast?: Forecast | null;
  initialAir?: AirQuality | null;
  /** Server-rendered prose, shown in its own card under the hourly forecast. */
  summary?: ReactNode;
}

/**
 * The live forecast view. Renders server-provided data immediately (so the
 * HTML is complete for visitors and crawlers alike), then keeps itself fresh
 * by calling Open-Meteo straight from the browser.
 */
export default function WeatherDashboard({
  place,
  initialForecast = null,
  initialAir = null,
  summary,
}: WeatherDashboardProps) {
  const { t, locale } = useI18n();
  const [units] = useUnits();
  const now = useNow();

  const [forecast, setForecast] = useState<Forecast | null>(initialForecast);
  const [air, setAir] = useState<AirQuality | null>(initialAir);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [favorites, setFavorites] = useFavorites();
  const [, setLastPlace] = useLocalStorage<PlaceRef | null>(LAST_PLACE_KEY, null);
  const placeRef = useRef(place);
  /** Bumped by every load, so a slow older response can't overwrite a newer one. */
  const requestRef = useRef(0);
  const loadingRef = useRef(false);
  const fetchedAtRef = useRef(initialForecast?.fetchedAt ?? 0);

  const load = useCallback(async () => {
    const { lat, lon } = placeRef.current;
    const request = ++requestRef.current;
    const isLatest = () => request === requestRef.current;
    loadingRef.current = true;
    setIsRefreshing(true);
    setError(null);
    try {
      const next = await fetchForecast(lat, lon);
      if (!isLatest()) return;
      fetchedAtRef.current = next.fetchedAt;
      setForecast(next);
      fetchAirQuality(lat, lon)
        .then((nextAir) => {
          if (isLatest()) setAir(nextAir);
        })
        .catch(() => {
          /* air quality is a bonus panel */
        });
    } catch (err) {
      if (isLatest()) setError(errorMessage(t, err));
    } finally {
      if (isLatest()) {
        loadingRef.current = false;
        setIsRefreshing(false);
      }
    }
  }, [t]);

  // Fetch when there's no server data, or when it's gone stale.
  useEffect(() => {
    if (!initialForecast || Date.now() - initialForecast.fetchedAt > STALE_AFTER_MS) {
      // Fetching on mount is the point of this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remember this place so the homepage can open with it next time.
  useEffect(() => {
    setLastPlace(place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, place.name]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  // The interval skips hidden tabs, so a tab (or installed app) brought back
  // after hours would show old data for up to ten minutes. Refresh on return
  // instead — also after a back/forward-cache restore or a lost connection.
  useEffect(() => {
    const refreshIfStale = () => {
      if (
        !loadingRef.current &&
        document.visibilityState === "visible" &&
        Date.now() - fetchedAtRef.current > REFRESH_INTERVAL_MS
      ) {
        load();
      }
    };
    // `pageshow` also fires on every ordinary load; only a cache restore counts.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) refreshIfStale();
    };
    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("online", refreshIfStale);
    return () => {
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", refreshIfStale);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const clock = now || forecast?.fetchedAt || 0;
  const hourly = useMemo(() => (forecast ? upcomingHours(forecast, 48, clock) : []), [forecast, clock]);
  const days = useMemo(() => (forecast ? upcomingDays(forecast, clock) : []), [forecast, clock]);
  const today = days[0];

  const theme = useMemo(
    () => (forecast ? themeForCode(forecast.current.code, forecast.current.isDay) : DEFAULT_THEME),
    [forecast]
  );

  const daylight = useMemo(
    () => (forecast && today ? daylightInfo(Math.floor(clock / 1000) || forecast.current.time, today) : null),
    [forecast, today, clock]
  );

  const insights = useMemo(
    () =>
      forecast && hourly.length
        ? buildInsights(t, forecast.current, hourly, today, forecast.timezone, {
            hour: (unix) => formatHour(unix, forecast.timezone, locale),
            temp: (c) => formatTemp(c, units),
            tempDelta: (c) => formatTempDelta(c, units),
            speed: (ms) => formatSpeed(ms, units),
          })
        : [],
    [forecast, hourly, today, t, locale, units]
  );

  const activities = useMemo(
    () => (forecast && hourly.length ? activityScores(forecast.current, hourly) : []),
    [forecast, hourly]
  );

  const activeId = favoriteId(place.lat, place.lon);
  const isFavorite = favorites.some((c) => c.id === activeId);

  const toggleFavorite = () => {
    if (isFavorite) {
      setFavorites((list) => list.filter((c) => c.id !== activeId));
      setToast(t.favorites.removed(place.name));
      return;
    }
    if (favorites.length >= MAX_FAVORITES) {
      setToast(t.favorites.limit(MAX_FAVORITES));
      return;
    }
    setFavorites((list) => [
      ...list,
      {
        id: activeId,
        name: place.name,
        cc: place.cc,
        lat: place.lat,
        lon: place.lon,
        path: place.path,
        i18n: place.i18n,
      },
    ]);
    setToast(t.favorites.saved(place.name));
  };

  const share = async () => {
    if (!forecast) return;
    const text = t.current.shareText(place.name, formatTemp(forecast.current.temp, units), describe(t, forecast.current.code));
    const url = place.path ? new URL(place.path, window.location.origin).href : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "WeatherNow", text, url });
        return;
      } catch (err) {
        // Closing the share sheet is a choice, not a failure — don't copy instead.
        if (err instanceof DOMException && err.name === "AbortError") return;
        /* share unavailable here (e.g. not allowed) — fall back to the clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} — ${url}`);
      setToast(t.current.copied);
    } catch {
      setToast(t.current.copyFailed);
    }
  };

  const moreLink = (view: "hourly" | "14-day", label: string) =>
    place.path ? (
      <Link
        href={viewPathFrom(locale, place.path, view)}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
      >
        {label}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    ) : undefined;

  return (
    <>
      {/* Ambient light from the current sky, behind the top of the page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem] opacity-[0.14] transition-[background] duration-700 dark:opacity-[0.22]"
        style={{
          background: `radial-gradient(60% 70% at 50% 0%, ${theme.stops[1]} 0%, transparent 100%)`,
        }}
      />

      <div className="space-y-4 sm:space-y-5">
        {error && <ErrorMessage message={error} onClose={() => setError(null)} onRetry={load} />}

        {!forecast && !error && <WeatherSkeleton label={t.common.loading} />}

        {forecast && (
          <>
            <CurrentWeatherCard
              name={place.name}
              countryName={place.countryName}
              current={forecast.current}
              tz={forecast.timezone}
              today={today}
              tomorrow={days[1]}
              theme={theme}
              units={units}
              isFavorite={isFavorite}
              onToggleFavorite={toggleFavorite}
              onRefresh={load}
              onShare={share}
              lastUpdated={forecast.fetchedAt}
              isRefreshing={isRefreshing}
              now={now}
            />

            {hourly.length > 0 && (
              <Card
                title={t.hourly.title}
                subtitle={t.hourly.subtitle}
                icon={<Clock className="h-4 w-4" aria-hidden="true" />}
                action={moreLink("hourly", t.dashboard.moreHours)}
                delay={1}
              >
                <HourlyForecast items={hourly.slice(0, 24)} tz={forecast.timezone} units={units} now={now} />
              </Card>
            )}

            {summary}

            <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-3">
              {days.length > 0 && (
                <Card
                  title={t.daily.title}
                  subtitle={t.daily.subtitle(days.length)}
                  icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
                  action={moreLink("14-day", t.dashboard.moreDays)}
                  className="lg:col-span-2"
                  delay={2}
                >
                  <WeeklyForecast
                    days={days}
                    hourly={forecast.hourly}
                    tz={forecast.timezone}
                    units={units}
                    nowTemp={forecast.current.temp}
                  />
                </Card>
              )}
              <div className="space-y-4 sm:space-y-5">
                {insights.length > 0 && <InsightsCard insights={insights} delay={3} />}
                {activities.length > 0 && <ActivityCard scores={activities} delay={4} />}
              </div>
            </div>

            <section aria-label={t.highlights.aria}>
              <HighlightsGrid current={forecast.current} hourly={hourly} units={units} uvMax={today?.uvMax ?? null} />
            </section>

            <div className="grid items-start gap-4 sm:gap-5 md:grid-cols-2">
              {today && daylight && (
                <SunMoonCard
                  sunrise={today.sunrise}
                  sunset={today.sunset}
                  time={forecast.current.time}
                  tz={forecast.timezone}
                  daylight={daylight}
                  southern={forecast.lat < 0}
                />
              )}
              {air && <AirQualityCard air={air} />}
            </div>

            <p className="px-1 text-center text-xs text-ink-3">
              {t.dashboard.footnote}
              <span className="pointer-coarse:hidden">
                {" · "}
                {t.dashboard.footnotePress}{" "}
                <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink-2">
                  /
                </kbd>{" "}
                {t.dashboard.footnoteKey}
              </span>
            </p>
          </>
        )}
      </div>

      {/* The live region stays mounted: screen readers announce changes to an
          existing region, not regions that appear together with their text. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2"
      >
        {toast && (
          <div className="animate-pop rounded-full bg-ink px-4 py-2.5 text-center text-sm font-medium text-canvas elev-2">
            {toast}
          </div>
        )}
      </div>
    </>
  );
}
