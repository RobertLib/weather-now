import type { Metadata } from "next";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { SITE_URL } from "@/lib/routes";
import { inter } from "@/app/fonts";
import WeatherIconDefs from "@/components/WeatherIconDefs";
import "@/app/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: { index: false, follow: true },
};

/**
 * `?theme=light|dark|auto` is read in the browser so the page stays cacheable.
 * `auto` keeps following the visitor's OS theme while the widget is open.
 */
const themeScript = `(function(){try{var t=new URLSearchParams(location.search).get("theme");var m=matchMedia("(prefers-color-scheme: dark)");var a=function(){document.documentElement.classList.toggle("dark",t==="dark"||(t!=="light"&&m.matches))};a();if(t!=="light"&&t!=="dark")m.addEventListener("change",a)}catch(e){}})();`;

/** Root layout of the widget; it sits under `[lang]` so `<html lang>` matches the widget. */
export default async function EmbedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    // `color-scheme: normal`, whatever the widget's theme: a frame whose scheme
    // differs from the host page's gets an opaque background, which would fill
    // the rounded corners. The widget's own colours never depend on it.
    <html
      lang={isLocale(lang) ? lang : DEFAULT_LOCALE}
      className={inter.variable}
      style={{ colorScheme: "normal" }}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-transparent font-sans antialiased">
        <WeatherIconDefs />
        {children}
      </body>
    </html>
  );
}
