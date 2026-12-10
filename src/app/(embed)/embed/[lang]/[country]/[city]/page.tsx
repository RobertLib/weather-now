import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { describe, getDictionary } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { getPlaceBySlug } from "@/lib/places";
import { absoluteUrl, placePath } from "@/lib/routes";
import { getForecast } from "@/lib/server-data";
import { upcomingDays } from "@/lib/openmeteo";
import { formatWeekday } from "@/lib/datetime";
import { themeForCode } from "@/lib/conditions";
import WeatherIcon from "@/components/WeatherIcon";
import SkyScene from "@/components/SkyScene";
import { Temp } from "@/components/Units";

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

type Params = Promise<{ lang: string; country: string; city: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, country, city } = await params;
  if (!isLocale(lang)) return {};
  const hit = getPlaceBySlug(lang, country, city);
  return hit ? { title: `${hit.place[lang]} – WeatherNow` } : {};
}

/** Compact, script-light forecast card meant to live inside an iframe. */
export default async function EmbedPage({ params }: { params: Params }) {
  const { lang, country: countrySlug, city } = await params;
  if (!isLocale(lang)) notFound();
  const hit = getPlaceBySlug(lang, countrySlug, city);
  if (!hit) notFound();
  const { place, country } = hit;
  const t = getDictionary(lang);
  const forecast = await getForecast(place.lat, place.lon);
  // Throwing (rather than rendering an error card) keeps ISR serving the last
  // good widget while Open-Meteo is down; failed renders aren't cached, so the
  // next request retries. A widget that was never rendered shows error.tsx.
  if (!forecast) throw new Error(`Forecast for ${place.en} unavailable`);
  const days = upcomingDays(forecast).slice(0, 4);
  const href = absoluteUrl(placePath(lang, country, place));

  const condition = describe(t, forecast.current.code);

  return (
    <I18nProvider locale={lang}>
      <div className="relative isolate h-65 overflow-hidden rounded-2xl text-white">
        <SkyScene theme={themeForCode(forecast.current.code, forecast.current.isDay)} compact />
        {/* The dark theme dims the sky so the widget sits on dark pages. */}
        <div aria-hidden="true" className="absolute inset-0 hidden bg-black/35 dark:block" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold tracking-tight">{place[lang]}</p>
              <p className="truncate text-xs text-white/80">{country[lang]}</p>
            </div>
            <a
              href={href}
              target="_blank"
              rel="noopener"
              className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-colors hover:bg-white/25"
            >
              {t.embed.full} →
            </a>
          </div>

          <div className="mt-1 flex items-center gap-3">
            <p className="tabular text-[3.25rem] leading-none font-extralight tracking-[-0.04em]">
              <Temp c={forecast.current.temp} />
            </p>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{condition}</p>
              <p className="tabular text-xs text-white/80">
                <Temp c={days[0]?.tempMax ?? forecast.current.temp} /> / <Temp c={days[0]?.tempMin ?? forecast.current.temp} />
              </p>
            </div>
            <WeatherIcon
              code={forecast.current.code}
              night={!forecast.current.isDay}
              className="ml-auto h-16 w-16 shrink-0 drop-shadow-lg"
              title={condition}
            />
          </div>

          <ul className="mt-auto grid grid-cols-4 gap-1.5">
            {days.map((d, i) => (
              <li key={d.date} className="rounded-xl bg-black/15 px-1 py-1.5 text-center backdrop-blur-md">
                <p className="text-[11px] font-medium text-white/85 capitalize">
                  {i === 0 ? t.common.today : formatWeekday(d.time, forecast.timezone, lang, "short")}
                </p>
                <WeatherIcon code={d.code} className="mx-auto my-0.5 h-7 w-7" animated={false} />
                <p className="tabular text-xs font-semibold">
                  <Temp c={d.tempMax} /> <span className="font-normal text-white/70"><Temp c={d.tempMin} /></span>
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-1.5 text-right text-[10px] text-white/75">
            <a href={href} target="_blank" rel="noopener" className="hover:underline">
              {t.embed.by}
            </a>
          </p>
        </div>
      </div>
    </I18nProvider>
  );
}
