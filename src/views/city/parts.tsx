import Link from "next/link";
import { ArrowRight, ArrowUpRight, Code2, MapPin, Mountain } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { Country, Place, nearbyPlaces, getCountry, placeRegion } from "@/lib/places";
import { CityView, CITY_VIEWS, countryPath, homePath, pagePath, placePath, worldPath } from "@/lib/routes";
import { favoriteId } from "@/lib/favorites";
import { Crumb } from "@/lib/schema";
import Breadcrumbs from "@/components/Breadcrumbs";
import FavoritesBar from "@/components/FavoritesBar";
import Card from "@/components/Card";

export function cityCrumbs(locale: Locale, country: Country, place: Place, extra: Crumb[] = []): Crumb[] {
  const t = getDictionary(locale);
  return [
    { name: t.common.home, path: homePath(locale) },
    { name: t.common.world, path: worldPath(locale) },
    { name: country[locale], path: countryPath(locale, country) },
    { name: place[locale], path: placePath(locale, country, place) },
    ...extra,
  ];
}

interface CityFrameProps {
  locale: Locale;
  place: Place;
  country: Country;
  view: CityView;
  month?: number;
  h1: string;
  lead?: string;
  crumbs: Crumb[];
  hasClimate: boolean;
  children: React.ReactNode;
}

/** Shared chrome for every city page: saved places, trail, heading, tabs, links out. */
export function CityFrame({ locale, place, country, view, month, h1, lead, crumbs, hasClimate, children }: CityFrameProps) {
  const t = getDictionary(locale);
  const views = CITY_VIEWS.filter((v) => v !== "climate" || hasClimate);
  const region = placeRegion(place, locale);
  const where = [region, country[locale]].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8">
      <div className="space-y-5">
        <FavoritesBar activeId={favoriteId(place.lat, place.lon)} />
        <Breadcrumbs crumbs={crumbs} label={t.common.breadcrumb} />
        <header>
          <h1 className="text-[2rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem]">
            {h1}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {where}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mountain className="h-4 w-4" aria-hidden="true" />
              {t.city.elevation(place.ele)}
            </span>
          </p>
          {lead && <p className="mt-4 max-w-3xl text-[15px] leading-7 text-pretty text-ink-2">{lead}</p>}
        </header>

        <nav aria-label={t.city.tabsAria} className="scroller -mx-4 scroll-px-4 border-b border-line px-4 sm:mx-0 sm:scroll-px-0 sm:px-0">
          <ul className="flex gap-1 sm:gap-2">
            {views.map((v) => {
              const active = v === view && (v !== "climate" || month === undefined);
              const within = v === view;
              return (
                <li key={v} className="shrink-0">
                  <Link
                    href={placePath(locale, country, place, v)}
                    aria-current={active ? "page" : undefined}
                    className={`relative block px-2.5 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                      within ? "text-ink" : "text-ink-3 hover:text-ink"
                    }`}
                  >
                    {t.city.tabs[v]}
                    {within && <span className="absolute inset-x-2.5 -bottom-px h-0.5 rounded-full bg-accent" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="mt-6 space-y-4 sm:mt-8 sm:space-y-5">
        {children}

        <NearbyLinks locale={locale} place={place} country={country} view={view} month={month} />

        {/* A fragment, not a query: crawlers treated every `?place=` as another
            URL of the widget page (hundreds of canonical duplicates). A plain
            link, because client navigation to an unknown fragment keeps the
            scroll position and would open the builder at its footer. */}
        <a
          href={`${pagePath(locale, "widget")}#place=${country.slug.en}/${place.slug.en}`}
          className="card group flex items-center gap-4 p-4 transition-colors hover:border-line-strong sm:p-5"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <Code2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex-1 text-sm font-medium text-ink">{t.city.embedCta}</span>
          <ArrowRight className="h-4 w-4 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

/** Same view for the nearest cities — the main internal-linking block. */
function NearbyLinks({
  locale,
  place,
  country,
  view,
  month,
}: {
  locale: Locale;
  place: Place;
  country: Country;
  view: CityView;
  month?: number;
}) {
  const t = getDictionary(locale);
  const nearby = nearbyPlaces(place, 8);
  if (!nearby.length) return null;

  return (
    <Card
      title={month !== undefined ? t.views.nearbyInMonth(month) : t.city.nearby}
      action={
        <Link
          href={countryPath(locale, country)}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
        >
          {t.city.moreIn(country[locale])}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      }
    >
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {nearby.map(({ place: p, km }) => {
          const c = getCountry(p.cc)!;
          return (
            <li key={p.id}>
              <Link
                href={placePath(locale, c, p, view, month)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-line-strong hover:bg-subtle"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{p[locale]}</span>
                  <span className="tabular block truncate text-xs text-ink-3">
                    {t.common.km(Math.round(km))}
                    {p.cc !== place.cc ? ` · ${c[locale]}` : ""}
                  </span>
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** A titled panel for server-rendered sections. */
export function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <Card title={title} action={aside}>
      {children}
    </Card>
  );
}

export function StatGrid({ items }: { items: Array<{ label: string; value: React.ReactNode }> }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl bg-subtle px-4 py-3">
          <dt className="text-xs text-ink-3">{item.label}</dt>
          <dd className="tabular mt-1 text-lg font-semibold tracking-[-0.01em] text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const tableWrap = "-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6";
export const tableClass =
  "w-full min-w-[34rem] border-collapse text-left text-sm [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-subtle/70";
export const thClass = "border-b border-line px-3 py-2.5 text-xs font-medium whitespace-nowrap text-ink-3";
export const tdClass = "border-b border-line px-3 py-3 whitespace-nowrap tabular text-ink-2";
