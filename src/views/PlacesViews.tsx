import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Locale } from "@/i18n/config";
import { describe, getDictionary } from "@/i18n";
import {
  CONTINENT_ORDER,
  COUNTRIES,
  PLACES,
  getCountryBySlug,
  isCountryHubIndexed,
  placeRegion,
  placesIn,
} from "@/lib/places";
import { countryPath, homePath, placePath, worldPath } from "@/lib/routes";
import { fitTitle, pageMetadata } from "@/lib/seo";
import { getSnapshots } from "@/lib/server-data";
import { tempColor } from "@/lib/palette";
import Breadcrumbs from "@/components/Breadcrumbs";
import WeatherIcon from "@/components/WeatherIcon";
import { Temp } from "@/components/Units";

function collator(locale: Locale) {
  return new Intl.Collator(locale === "cs" ? "cs" : "en");
}

const h1Class = "text-[2rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem]";
const leadClass = "mt-3 max-w-3xl text-[15px] leading-7 text-pretty text-ink-2 sm:text-base";

/* ------------------------------------------------------------------ world */

export function worldMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale);
  return pageMetadata({
    locale,
    title: t.world.title,
    description: t.world.description(PLACES.length),
    path: worldPath(locale),
    alternates: { en: worldPath("en"), cs: worldPath("cs") },
    absoluteTitle: true,
  });
}

export function WorldView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const sort = collator(locale);
  const byContinent = CONTINENT_ORDER.map((code) => ({
    code,
    countries: COUNTRIES.filter((c) => c.continent === code).sort((a, b) => sort.compare(a[locale], b[locale])),
  })).filter((g) => g.countries.length);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-5 pb-16 sm:px-6 sm:pt-8">
      <div className="space-y-5">
        <Breadcrumbs
          crumbs={[
            { name: t.common.home, path: homePath(locale) },
            { name: t.common.world, path: worldPath(locale) },
          ]}
          label={t.common.breadcrumb}
        />
        <header>
          <h1 className={h1Class}>{t.world.h1}</h1>
          <p className={leadClass}>{t.world.lead(PLACES.length, COUNTRIES.length)}</p>
        </header>
        {/* Jump links: the continents are long lists on a phone. */}
        <nav aria-label={t.common.world} className="scroller -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {byContinent.map((group) => (
            <a
              key={group.code}
              href={`#${group.code.toLowerCase()}`}
              className="inline-flex h-8 shrink-0 items-center rounded-full border border-line bg-surface px-3 text-[13px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
            >
              {t.continents[group.code]}
            </a>
          ))}
        </nav>
      </div>
      {byContinent.map((group) => (
        <section key={group.code} id={group.code.toLowerCase()} aria-labelledby={`${group.code}-title`} className="scroll-mt-24">
          <h2 id={`${group.code}-title`} className="mb-3 flex items-baseline gap-2 text-lg font-semibold tracking-tight text-ink">
            {t.continents[group.code]}
            <span className="text-sm font-normal text-ink-3" aria-hidden="true">{group.countries.length}</span>
          </h2>
          {/* Hairlines drawn by each cell's 1px ring, so a short last row
              leaves blank surface rather than grey gaps. */}
          <ul className="card grid grid-cols-1 gap-px overflow-hidden p-0 sm:grid-cols-2 lg:grid-cols-4">
            {group.countries.map((c) => (
              <li key={c.cc} className="bg-surface shadow-[0_0_0_1px_var(--color-line)]">
                <Link
                  href={countryPath(locale, c)}
                  className="group flex h-full items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-subtle"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink">{c[locale]}</span>
                    <span className="block text-xs text-ink-3">{t.world.cities(placesIn(c.cc).length)}</span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-line-strong transition-colors group-hover:text-ink-3"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- country */

export function countryMetadata(locale: Locale, slug: string): Metadata {
  const country = getCountryBySlug(locale, slug);
  if (!country) return {};
  const t = getDictionary(locale);
  const places = placesIn(country.cc);
  const sample = places.slice(0, 3).map((p) => p[locale]).join(", ");
  return pageMetadata({
    locale,
    title: fitTitle(t.country.title(country[locale])),
    description: t.country.description(country[locale], places.length, sample),
    path: countryPath(locale, country),
    alternates: { en: countryPath("en", country), cs: countryPath("cs", country) },
    absoluteTitle: true,
    noindex: !isCountryHubIndexed(country.cc),
  });
}

export async function CountryView({ locale, slug }: { locale: Locale; slug: string }) {
  const country = getCountryBySlug(locale, slug);
  if (!country) notFound();
  const t = getDictionary(locale);
  const places = placesIn(country.cc);
  const snaps = await getSnapshots(places);
  const rows = places.map((place, i) => ({ place, snap: snaps[i] }));
  const live = rows.filter((r) => r.snap);
  const warmest = live.reduce<(typeof rows)[number] | null>((b, r) => (!b || r.snap!.temp > b.snap!.temp ? r : b), null);
  const coldest = live.reduce<(typeof rows)[number] | null>((b, r) => (!b || r.snap!.temp < b.snap!.temp ? r : b), null);
  const sort = collator(locale);
  const alphabetical = [...rows].sort((a, b) => sort.compare(a.place[locale], b.place[locale]));
  const name = country[locale];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-5 pb-16 sm:px-6 sm:pt-8">
      <div className="space-y-5">
        <Breadcrumbs
          crumbs={[
            { name: t.common.home, path: homePath(locale) },
            { name: t.common.world, path: worldPath(locale) },
            { name, path: countryPath(locale, country) },
          ]}
          label={t.common.breadcrumb}
        />
        <header>
          <h1 className={h1Class}>{t.country.h1(name)}</h1>
          <p className={leadClass}>
            {t.country.lead(name, places.length)}{" "}
            {warmest && warmest !== coldest && (
              <>
                {t.country.warmest(warmest.place[locale], warmest.snap!.temp)}{" "}
                {t.country.coldest(coldest!.place[locale], coldest!.snap!.temp)}
              </>
            )}
          </p>
        </header>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {alphabetical.map(({ place, snap }) => {
          const region = placeRegion(place, locale);
          return (
            <li key={place.id}>
              <Link
                href={placePath(locale, country, place)}
                className="group card relative flex items-center justify-between gap-3 overflow-hidden py-3 pr-4 pl-5 transition-[border-color,box-shadow] hover:border-line-strong hover:elev-2"
              >
                {snap && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1"
                    style={{ background: tempColor(snap.temp) }}
                  />
                )}
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{place[locale]}</span>
                  <span className="block truncate text-xs text-ink-3">
                    {snap ? describe(t, snap.code) : region}
                    {snap && region ? ` · ${region}` : ""}
                  </span>
                </span>
                {snap && (
                  <span className="flex shrink-0 items-center gap-2">
                    <WeatherIcon code={snap.code} night={!snap.isDay} className="h-8 w-8" animated={false} />
                    <span className="tabular w-11 text-right text-xl font-light tracking-tight text-ink">
                      <Temp c={snap.temp} />
                    </span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
