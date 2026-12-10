"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Loader2, LocateFixed, MapPin, Search, TrendingUp, X } from "lucide-react";
import { GeoLocation } from "@/types/weather";
import { searchLocations } from "@/lib/openmeteo";
import {
  IndexPlace,
  PlaceIndex,
  indexCountryName,
  indexPlaceName,
  indexPlacePath,
  loadPlaceIndex,
  matchPlaces,
} from "@/lib/places-client";
import { resolvePlaceHref } from "@/lib/navigation-client";
import { POPULAR } from "@/lib/popular";
import { useI18n } from "@/i18n/client";
import ErrorMessage from "./ErrorMessage";

/** One row in the list: a curated city (with its page) or a geocoder hit. */
interface Suggestion {
  key: string;
  name: string;
  detail: string;
  lat: number;
  lon: number;
  href?: string;
  geo?: GeoLocation;
}

/** How many popular places the empty search box offers. */
const POPULAR_SHOWN = 6;

interface SearchBarProps {
  /**
   * `hero`: a large field with a floating suggestion list (homepage).
   * `palette`: the body of the search dialog, with the list always shown.
   */
  variant?: "hero" | "palette";
  autoFocus?: boolean;
  /** Surfaces geolocation failures to the page; shown under the box otherwise. */
  onError?: (message: string) => void;
  /** Called after a place was picked and navigation started. */
  onDone?: () => void;
  /** Palette only: the close button. */
  onCancel?: () => void;
}

export default function SearchBar({
  variant = "hero",
  autoFocus = false,
  onError,
  onDone,
  onCancel,
}: SearchBarProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const listId = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const palette = variant === "palette";

  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<PlaceIndex | null>(null);
  const [remote, setRemote] = useState<{ term: string; results: GeoLocation[] } | null>(null);
  const [open, setOpen] = useState(palette);
  const [highlight, setHighlight] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const reportGeoError = (message: string) => (onError ? onError(message) : setGeoError(message));

  const term = query.trim();
  const searchable = term.length >= 2;

  const ensureIndex = () => {
    if (!index) loadPlaceIndex().then(setIndex).catch(() => {});
  };

  // The palette shows popular places straight away.
  useEffect(() => {
    if (palette) ensureIndex();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette]);

  const fromIndex = (p: IndexPlace, idx: PlaceIndex): Suggestion => ({
    key: `p${p[0]}`,
    name: indexPlaceName(p, locale),
    detail: indexCountryName(idx, p[1], locale),
    lat: p[6],
    lon: p[7],
    href: indexPlacePath(idx, p, locale),
  });

  const local = useMemo(
    () => (index && searchable ? matchPlaces(index, term, 4).map((p) => fromIndex(p, index)) : []),
    // fromIndex only depends on locale, which is stable per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, term, searchable]
  );
  const remoteResults = remote?.term === term ? remote.results : null;
  const searching = searchable && remoteResults === null;

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!searchable) return [];
    const merged = [...local];
    const seen = new Set(local.map((s) => `${s.lat.toFixed(1)},${s.lon.toFixed(1)}`));
    for (const r of remoteResults ?? []) {
      const key = `${r.lat.toFixed(1)},${r.lon.toFixed(1)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        key: `g${r.id ?? key}`,
        name: r.name,
        detail: [r.admin1, r.country].filter(Boolean).join(", "),
        lat: r.lat,
        lon: r.lon,
        geo: r,
      });
    }
    return merged.slice(0, palette ? 8 : 6);
  }, [searchable, local, remoteResults, palette]);

  const popular = useMemo(() => {
    if (!index) return [];
    return POPULAR[locale].slice(0, POPULAR_SHOWN).flatMap(([cc, slug]) => {
      const p = index.places.find((x) => x[1] === cc && x[4] === slug);
      return p ? [fromIndex(p, index)] : [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      let results: GeoLocation[] = [];
      try {
        results = await searchLocations(term, locale);
      } catch {
        /* local matches only */
      }
      if (!stale) setRemote({ term, results });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [term, locale]);

  useEffect(() => {
    if (palette) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [palette]);

  const go = async (s: Suggestion) => {
    setQuery("");
    if (!palette) setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    setBusy(true);
    const href =
      s.href ??
      (await resolvePlaceHref(locale, {
        id: s.geo?.id,
        name: s.name,
        lat: s.lat,
        lon: s.lon,
        cc: s.geo?.cc,
      }));
    router.push(href);
    setBusy(false);
    onDone?.();
  };

  const locate = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      reportGeoError(t.errors.geoUnsupported);
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const href = await resolvePlaceHref(locale, {
          lat: coords.latitude,
          lon: coords.longitude,
          name: t.search.yourLocation,
        });
        router.push(href);
        setBusy(false);
        onDone?.();
      },
      () => {
        reportGeoError(t.errors.geoFailed);
        setBusy(false);
      },
      { timeout: 10_000 }
    );
  };

  const showSuggestions = open && searchable;
  const showPopular = open && !searchable && popular.length > 0;
  const expanded = showSuggestions || showPopular;
  // Whichever list is shown; arrow keys and Enter work on both.
  const list = searchable ? suggestions : popular;
  const active = open && highlight >= 0 && highlight < list.length ? highlight : -1;
  const optionId = (i: number) => `${listId}-option-${i}`;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const pick = suggestions[active] ?? suggestions[0];
    if (pick) go(pick);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && !palette) {
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && active >= 0) {
      // Also covers the popular list, where the submit button is disabled.
      event.preventDefault();
      go(list[active]);
      return;
    }
    if (!list.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1 >= list.length ? 0 : h + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlight((h) => (h <= 0 || h >= list.length ? list.length - 1 : h - 1));
    }
  };

  const input = (
    <>
      <label htmlFor={inputId} className="sr-only">
        {t.search.label}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        value={query}
        autoFocus={autoFocus}
        onChange={(event) => {
          setQuery(event.target.value);
          setHighlight(-1);
          setOpen(true);
          ensureIndex();
        }}
        onFocus={() => {
          setOpen(true);
          setHighlight(-1);
          ensureIndex();
        }}
        onKeyDown={onKeyDown}
        placeholder={t.search.placeholder}
        className={`min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none ${
          palette ? "h-14 text-base" : "h-12 text-base sm:text-[17px]"
        }`}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
      />
      {(searching || busy) && (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-3" aria-hidden="true" />
      )}
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
          aria-label={t.search.clear}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </>
  );

  const options =
    list.length > 0 ? (
      <div
        id={listId}
        role="listbox"
        aria-labelledby={showPopular ? `${listId}-label` : undefined}
        aria-label={showPopular ? undefined : t.search.suggestions}
        className="space-y-0.5"
      >
        {list.map((s, i) => (
          // Focus stays in the input (combobox pattern), so options aren't
          // tab stops; arrow keys move `aria-activedescendant`.
          <button
            key={s.key}
            id={optionId(i)}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            onPointerEnter={() => setHighlight(i)}
            onClick={() => go(s)}
            className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
              i === active ? "bg-subtle" : "hover:bg-subtle"
            }`}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-ink-3 ${
                i === active ? "bg-surface text-accent" : "bg-subtle"
              }`}
            >
              {showPopular ? (
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <MapPin className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">{s.name}</span>
              <span className="block truncate text-xs text-ink-3">{s.detail}</span>
            </span>
            {!showPopular && !s.href && (
              <span className="tabular hidden shrink-0 text-[11px] text-ink-3 sm:inline">
                {s.lat.toFixed(1)}°, {s.lon.toFixed(1)}°
              </span>
            )}
            <CornerDownLeft
              className={`h-4 w-4 shrink-0 text-ink-3 ${i === active ? "opacity-100" : "opacity-0"}`}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    ) : (
      <p role="status" className="px-3 py-6 text-center text-sm text-ink-3">
        {searching ? t.search.searching : t.search.noMatch}
      </p>
    );

  const popularLabel = showPopular && (
    <p id={`${listId}-label`} className="px-2.5 pt-2 pb-1.5 text-xs font-medium text-ink-3">
      {t.search.popular}
    </p>
  );

  if (palette) {
    return (
      <div className="flex max-h-[min(560px,calc(100dvh-6rem))] flex-col">
        <form
          onSubmit={submit}
          className="flex items-center gap-3 border-b border-line px-4"
          role="search"
          aria-label={t.search.aria}
        >
          <Search className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
          {input}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="grid shrink-0 place-items-center rounded-md text-[11px] font-medium text-ink-3 transition-colors hover:text-ink pointer-fine:border pointer-fine:border-line pointer-fine:px-1.5 pointer-fine:py-0.5 pointer-coarse:h-9 pointer-coarse:w-9 pointer-coarse:rounded-full"
              aria-label={t.search.close}
            >
              {/* A keyboard hint where there is a keyboard, a plain close icon on touch screens. */}
              <span className="pointer-coarse:hidden">Esc</span>
              <X className="hidden h-5 w-5 pointer-coarse:block" aria-hidden="true" />
            </button>
          )}
        </form>
        <div className="overflow-y-auto overscroll-contain p-2">
          {!searchable && (
            <button
              type="button"
              onClick={locate}
              disabled={busy}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-subtle disabled:opacity-60"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-ink">{t.search.locate}</span>
            </button>
          )}
          {geoError && (
            <div className="px-1 py-2">
              <ErrorMessage message={geoError} onClose={() => setGeoError(null)} />
            </div>
          )}
          {popularLabel}
          {(searchable || popular.length > 0) && options}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="relative">
      <form
        onSubmit={submit}
        className="card elev-2 flex items-center gap-2 py-1.5 pr-1.5 pl-4 transition-[border-color,box-shadow] focus-within:border-accent/60 focus-within:ring-4 focus-within:ring-accent/15"
        role="search"
        aria-label={t.search.aria}
      >
        <Search className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
        {input}
        <button
          type="button"
          onClick={locate}
          disabled={busy}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50"
          aria-label={t.search.locate}
          title={t.search.locate}
        >
          <LocateFixed className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="submit"
          disabled={busy || !suggestions.length}
          className="hidden h-11 shrink-0 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex"
        >
          {t.search.submit}
        </button>
      </form>

      {geoError && (
        <div className="mt-2">
          <ErrorMessage message={geoError} onClose={() => setGeoError(null)} />
        </div>
      )}

      {expanded && (
        <div className="card elev-2 animate-pop absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-y-auto bg-raised p-1.5">
          {popularLabel}
          {options}
        </div>
      )}
    </div>
  );
}
