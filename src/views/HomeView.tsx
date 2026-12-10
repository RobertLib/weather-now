import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarRange, ChartColumn, MessageSquareText, ShieldCheck } from "lucide-react";
import { Locale } from "@/i18n/config";
import { describe, getDictionary } from "@/i18n";
import { CONTINENT_ORDER, COUNTRIES, getCountry, placesIn, popularPlaces } from "@/lib/places";
import { countryPath, homePath, placePath, worldPath } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { getSnapshots } from "@/lib/server-data";
import { tempColor } from "@/lib/palette";
import WeatherIcon from "@/components/WeatherIcon";
import { Temp } from "@/components/Units";
import HomeClient from "./HomeClient";

export function homeMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale);
  return pageMetadata({
    locale,
    title: t.home.title,
    description: t.home.description,
    path: homePath(locale),
    alternates: { en: homePath("en"), cs: homePath("cs") },
    absoluteTitle: true,
  });
}

const WHY_ICONS = [CalendarRange, MessageSquareText, ChartColumn, ShieldCheck];

export async function HomeView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const popular = popularPlaces(locale);
  const snaps = await getSnapshots(popular);

  // A handful of countries per continent keeps the block scannable.
  const continents = CONTINENT_ORDER.map((code) => ({
    code,
    countries: COUNTRIES.filter((c) => c.continent === code)
      .sort((a, b) => placesIn(b.cc).length - placesIn(a.cc).length)
      .slice(0, 6),
  })).filter((g) => g.countries.length);

  const allLink = (
    <Link
      href={worldPath(locale)}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-accent transition-colors hover:bg-accent-soft"
    >
      {t.home.allCountries}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );

  return (
    <div className="relative">
      {/* A faint dot grid behind the hero, fading out towards the content. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] mask-[radial-gradient(70%_70%_at_50%_0%,black,transparent)] bg-size-[22px_22px] opacity-70"
      />
      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-8 pb-16 sm:px-6 sm:pt-14">
        <HomeClient
          intro={
            <header className="animate-enter">
              <h1 className="text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-[3.5rem]">
                {t.home.h1}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-pretty text-ink-2 sm:text-lg sm:leading-8">{t.home.lead}</p>
            </header>
          }
        />

        <section aria-labelledby="popular-title" className="pt-6 sm:pt-10">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 id="popular-title" className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {t.home.popular}
              </h2>
              <p className="mt-1 text-sm text-ink-3">{t.home.popularSub}</p>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {popular.map((place, i) => {
              const snap = snaps[i];
              const country = getCountry(place.cc)!;
              return (
                <li key={place.id}>
                  <Link
                    href={placePath(locale, country, place)}
                    className="group card relative flex h-full flex-col justify-between gap-4 overflow-hidden p-4 transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:elev-2"
                  >
                    {snap && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-0.75"
                        style={{ background: tempColor(snap.temp) }}
                      />
                    )}
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{place[locale]}</span>
                        <span className="block truncate text-xs text-ink-3">{country[locale]}</span>
                      </span>
                      <ArrowRight
                        className="mt-1 h-4 w-4 shrink-0 -translate-x-1 text-ink-3 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                    {snap ? (
                      <span className="flex items-end justify-between gap-2">
                        <span className="min-w-0">
                          <span className="tabular block text-[1.75rem] leading-none font-light tracking-tight text-ink">
                            <Temp c={snap.temp} />
                          </span>
                          <span className="mt-1.5 block truncate text-xs text-ink-2">{describe(t, snap.code)}</span>
                        </span>
                        <WeatherIcon code={snap.code} night={!snap.isDay} className="h-10 w-10 shrink-0" animated={false} />
                      </span>
                    ) : (
                      <span className="text-xs text-ink-3">—</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="browse-title" className="pt-6 sm:pt-10">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 id="browse-title" className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {t.home.browse}
            </h2>
            {allLink}
          </div>
          <div className="card grid gap-x-6 gap-y-6 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
            {continents.map((group) => (
              <div key={group.code}>
                <h3 className="text-xs font-medium tracking-wide text-ink-3 uppercase">{t.continents[group.code]}</h3>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {group.countries.map((c) => (
                    <li key={c.cc}>
                      <Link
                        href={countryPath(locale, c)}
                        className="inline-flex h-8 items-center rounded-full border border-line px-3 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:bg-subtle hover:text-ink"
                      >
                        {c[locale]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="why-title" className="pt-6 sm:pt-10">
          <h2 id="why-title" className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {t.home.whyTitle}
          </h2>
          <dl className="mt-5 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.why.map(([title, text], i) => {
              const Icon = WHY_ICONS[i % WHY_ICONS.length];
              return (
                <div key={title}>
                  <dt>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="mt-4 block font-medium text-ink">{title}</span>
                  </dt>
                  <dd className="mt-1.5 text-sm leading-6 text-ink-2">{text}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>
    </div>
  );
}
