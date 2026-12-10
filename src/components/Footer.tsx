import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { getCountry, popularPlaces, topCountries } from "@/lib/places";
import { CLIMATE_PROVIDERS } from "@/lib/climate";
import { countryPath, homePath, pagePath, placePath, worldPath } from "@/lib/routes";
import LanguageLink from "./LanguageLink";
import Copyright from "./Copyright";
import { LogoMark, Wordmark } from "./Logo";

/** GitHub mark — lucide-react dropped brand icons in v1, so it lives inline. */
function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

const linkClass = "text-ink-2 transition-colors hover:text-ink";
const creditClass = "underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink";

/**
 * Site-wide footer. Besides the usual links it carries the most popular city
 * and country pages, so every page passes crawlers into the forecast pages.
 */
export default function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const popular = popularPlaces(locale);
  const countries = topCountries(locale);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr]">
          <div>
            <Link href={homePath(locale)} className="inline-flex items-center gap-2.5" aria-label="WeatherNow">
              <LogoMark className="h-8 w-8" />
              <Wordmark />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-2">{t.footer.blurb}</p>
            <a
              href="https://github.com/RobertLib/weather-now"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-full border border-line px-3.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
            >
              <GithubMark className="h-4 w-4" />
              {t.footer.source}
            </a>
          </div>

          <FooterColumn title={t.footer.popular}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {popular.map((place) => {
                const country = getCountry(place.cc)!;
                return (
                  <li key={place.id}>
                    <Link href={placePath(locale, country, place)} className={linkClass}>
                      {place[locale]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </FooterColumn>

          <FooterColumn title={t.footer.countries}>
            <ul className="space-y-2.5 text-sm">
              {countries.map((country) => (
                <li key={country.cc}>
                  <Link href={countryPath(locale, country)} className={linkClass}>
                    {country[locale]}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={worldPath(locale)}
                  className="inline-flex items-center gap-1 font-medium text-accent transition-colors hover:text-accent-strong"
                >
                  {t.footer.allCountries}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </FooterColumn>

          <FooterColumn title={t.footer.project}>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href={pagePath(locale, "widget")} className={linkClass}>
                  {t.footer.widget}
                </Link>
              </li>
              <li>
                <Link href={pagePath(locale, "about")} className={linkClass}>
                  {t.footer.about}
                </Link>
              </li>
              <li>
                <Link href={pagePath(locale, "privacy")} className={linkClass}>
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href={pagePath(locale, "terms")} className={linkClass}>
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <LanguageLink to={locale === "en" ? "cs" : "en"} className={linkClass}>
                  {t.nav.switchTo}
                </LanguageLink>
              </li>
            </ul>
          </FooterColumn>
        </div>

        <div className="mt-12 space-y-3 border-t border-line pt-6 text-xs leading-relaxed text-ink-3">
          <p>
            {t.footer.data}{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noopener" className={creditClass}>
              Open-Meteo.com
            </a>{" "}
            (
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className={creditClass}>
              CC BY 4.0
            </a>
            ) · {t.footer.climateData}{" "}
            {CLIMATE_PROVIDERS.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ", "}
                <a href={p.url} target="_blank" rel="noopener" className={creditClass}>
                  {p.name}
                </a>
              </span>
            ))}{" "}
            · {t.footer.placesData}{" "}
            <a href="https://www.geonames.org/" target="_blank" rel="noopener" className={creditClass}>
              GeoNames
            </a>{" "}
            (
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" className={creditClass}>
              CC BY 4.0
            </a>
            )
          </p>
          <p className="max-w-3xl">{t.footer.disclaimer}</p>
          <Copyright text={t.footer.copyright(year)} year={year} />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-[13px] font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}
