"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, X } from "lucide-react";
import { SavedCity } from "@/types/weather";
import { formatTemp } from "@/lib/units";
import { Snapshot, fetchSnapshots } from "@/lib/openmeteo";
import { tempColor } from "@/lib/palette";
import { homePath } from "@/lib/routes";
import { localizePlace } from "@/lib/places-client";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useUnits } from "@/hooks/useUnits";
import { useI18n } from "@/i18n/client";
import WeatherIcon from "./WeatherIcon";

export const FAVORITES_KEY = "weathernow:favorites";
export const MAX_FAVORITES = 8;

/** Older saves used `country` for the country code. */
type StoredCity = SavedCity & { country?: string };

export function useFavorites() {
  return useLocalStorage<StoredCity[]>(FAVORITES_KEY, []);
}

function hrefFor(city: StoredCity, base: string): string {
  if (city.path) return city.path;
  // Same ~1 km rounding as `resolvePlaceHref`; older saves may be more precise.
  const params = new URLSearchParams({
    lat: city.lat.toFixed(2),
    lon: city.lon.toFixed(2),
    name: city.name,
  });
  return `${base}?${params}`;
}

/**
 * Saved places with live temperatures, fetched in one batched request.
 * `activeId` (see `favoriteId`) highlights the place being viewed.
 */
export default function FavoritesBar({ activeId }: { activeId?: string | null }) {
  const { t, locale } = useI18n();
  const [cities, setCities] = useFavorites();
  const [units] = useUnits();
  const [previews, setPreviews] = useState<Record<string, Snapshot>>({});
  const key = cities.map((c) => c.id).join("|");

  useEffect(() => {
    if (!cities.length) return;
    let stale = false;
    fetchSnapshots(cities)
      .then((snaps) => {
        if (stale) return;
        const next: Record<string, Snapshot> = {};
        snaps.forEach((snap, i) => {
          if (snap) next[cities[i].id] = snap;
        });
        setPreviews(next);
      })
      .catch(() => {
        /* previews are decorative */
      });
    return () => {
      stale = true;
    };
    // Only refetch when the set of places changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!cities.length) return null;
  const base = homePath(locale);

  return (
    <nav aria-label={t.favorites.heading} className="animate-enter flex items-center gap-3">
      <p className="hidden shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink-3 sm:flex">
        <Star className="h-3.5 w-3.5" aria-hidden="true" />
        {t.favorites.heading}
      </p>
      <ul className="scroller -mx-4 flex min-w-0 flex-1 scroll-px-4 gap-2 px-4 py-0.5 sm:mx-0 sm:scroll-px-0 sm:px-0">
        {cities.map((stored) => {
          // Saved in either language; show it in the current one.
          const city = localizePlace(stored, locale);
          const preview = previews[city.id];
          const active = city.id === activeId;

          return (
            <li key={city.id} className="shrink-0">
              <div
                className={`group flex h-10 items-center gap-1 rounded-full border pr-1 pl-1.5 transition-colors ${
                  active
                    ? "border-accent/50 bg-accent-soft"
                    : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <Link
                  href={hrefFor(city, base)}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center gap-1.5 rounded-full pr-1 text-sm"
                >
                  {preview ? (
                    <WeatherIcon code={preview.code} night={!preview.isDay} className="h-7 w-7 shrink-0" animated={false} />
                  ) : (
                    <span className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-subtle" />
                  )}
                  <span className="max-w-36 truncate font-medium text-ink">{city.name}</span>
                  <span className="tabular inline-flex items-center gap-1 text-ink-2">
                    {preview && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: tempColor(preview.temp) }}
                        aria-hidden="true"
                      />
                    )}
                    {preview ? formatTemp(preview.temp, units) : "—"}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setCities((current) => current.filter((c) => c.id !== city.id))}
                  aria-label={t.favorites.remove(city.name)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
