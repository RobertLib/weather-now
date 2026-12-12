import { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { themeBootstrapScript } from "@/lib/theme";
import { organizationSchema, websiteSchema } from "@/lib/schema";
import { inter } from "@/app/fonts";
import Navigation from "./Navigation";
import Footer from "./Footer";
import JsonLd from "./JsonLd";
import SiteAnalytics from "./SiteAnalytics";
import WeatherIconDefs from "./WeatherIconDefs";
import "@/app/globals.css";

/** The `<html>` frame shared by both language trees (each has its own root layout). */
export default function SiteShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = getDictionary(locale);
  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      {/* This renders inside root layouts, where a plain <head> is correct;
          the rule targets the Pages Router and only fires because this file
          lives outside app/. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        {/* Applies the saved theme before first paint to avoid a flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="antialiased">
        <WeatherIconDefs />
        <I18nProvider locale={locale}>
          <JsonLd
            data={[websiteSchema(t.meta.siteName, t.meta.description, locale), organizationSchema(t.meta.siteName)]}
          />
          <div className="flex min-h-screen flex-col">
            <Navigation />
            <main id="main" className="relative flex-1">
              {children}
            </main>
            <Footer locale={locale} />
          </div>
        </I18nProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
