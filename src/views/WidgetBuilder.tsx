"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { getDictionary } from "@/i18n";
import { PlaceIndex, indexPlacePath, loadPlaceIndex } from "@/lib/places-client";
import { SITE_URL, absoluteUrl, embedPath } from "@/lib/routes";

type Theme = "auto" | "light" | "dark";

const label = "mb-2 block text-sm font-medium text-ink";
const segment =
  "inline-flex cursor-pointer items-center rounded-[0.6rem] px-3.5 py-1.5 text-sm text-ink-2 transition-colors hover:text-ink has-checked:bg-surface has-checked:font-medium has-checked:text-ink has-checked:shadow-[var(--elev-1)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent dark:has-checked:bg-line-strong";

/** Pick a city, theme and language; preview the widget and copy its snippet. */
export default function WidgetBuilder() {
  const { t, locale } = useI18n();
  const [index, setIndex] = useState<PlaceIndex | null>(null);
  const [placeKey, setPlaceKey] = useState("");
  const [theme, setTheme] = useState<Theme>("auto");
  const [lang, setLang] = useState<Locale>(locale);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadPlaceIndex()
      .then((idx) => {
        setIndex(idx);
        // `#place=czechia/prague` (English slugs) preselects a city; the older
        // `?place=` form still works for links already out there.
        const wanted =
          new URLSearchParams(window.location.hash.slice(1)).get("place") ??
          new URLSearchParams(window.location.search).get("place");
        const match = wanted && idx.places.find((p) => `${idx.countries[p[1]][2]}/${p[4]}` === wanted);
        setPlaceKey(String((match || idx.places[0])[0]));
      })
      .catch(() => {});
  }, []);

  const groups = useMemo(() => {
    if (!index) return [];
    const L = lang === "en" ? 0 : 1;
    const collator = new Intl.Collator(lang);
    const byCc = new Map<string, PlaceIndex["places"]>();
    for (const p of index.places) byCc.set(p[1], [...(byCc.get(p[1]) ?? []), p]);
    return [...byCc.entries()]
      .map(([cc, places]) => ({
        cc,
        name: index.countries[cc][L],
        places: [...places].sort((a, b) => collator.compare(a[2 + L] as string, b[2 + L] as string)),
      }))
      .sort((a, b) => collator.compare(a.name, b.name));
  }, [index, lang]);

  const selected = index?.places.find((p) => String(p[0]) === placeKey);
  const L = lang === "en" ? 0 : 1;
  const country = selected && index ? index.countries[selected[1]] : null;
  const embedSrc =
    selected && country ? `${embedPath(lang, country[2 + L], selected[4 + L] as string)}?theme=${theme}` : null;
  const pageUrl =
    selected && index ? absoluteUrl(indexPlacePath(index, selected, lang)) : SITE_URL;
  const name = selected ? selected[2 + L] : "";
  // The snippet speaks the widget's language, not necessarily the page's.
  const credit = getDictionary(lang).widget.credit;

  const snippet = embedSrc
    ? `<iframe src="${SITE_URL}${embedSrc}" title="${name} – WeatherNow" width="100%" height="260" style="border:0;border-radius:16px;max-width:420px" loading="lazy"></iframe>\n<p style="font:12px/1.4 system-ui,sans-serif;margin:4px 0 0">${credit} <a href="${pageUrl}">WeatherNow</a></p>`
    : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked; the code is still selectable */
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26.25rem)] lg:gap-10">
      <div className="space-y-6">
        <label className="block">
          <span className={label}>{t.widget.city}</span>
          <span className="relative block">
            <select
              className="h-11 w-full appearance-none rounded-xl border border-line bg-surface pr-10 pl-3.5 text-sm text-ink transition-colors hover:border-line-strong disabled:opacity-60"
              value={placeKey}
              onChange={(e) => setPlaceKey(e.target.value)}
              disabled={!index}
            >
              {!index && <option>{t.widget.cityPlaceholder}</option>}
              {groups.map((g) => (
                <optgroup key={g.cc} label={g.name}>
                  {g.places.map((p) => (
                    <option key={p[0]} value={p[0]}>
                      {p[2 + L]}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          </span>
        </label>

        <div className="flex flex-wrap gap-x-8 gap-y-6">
          <fieldset>
            <legend className={label}>{t.widget.theme}</legend>
            <div className="inline-flex gap-0.5 rounded-xl bg-subtle p-1">
              {(["auto", "light", "dark"] as Theme[]).map((option) => (
                <label key={option} className={segment}>
                  <input
                    type="radio"
                    name="theme"
                    value={option}
                    checked={theme === option}
                    onChange={() => setTheme(option)}
                    className="sr-only"
                  />
                  {t.widget.themes[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={label}>{t.widget.language}</legend>
            <div className="inline-flex gap-0.5 rounded-xl bg-subtle p-1">
              {(["en", "cs"] as Locale[]).map((option) => (
                <label key={option} className={segment}>
                  <input
                    type="radio"
                    name="lang"
                    value={option}
                    checked={lang === option}
                    onChange={() => setLang(option)}
                    className="sr-only"
                  />
                  {option === "en" ? "English" : "Čeština"}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="widget-code" className="text-sm font-medium text-ink">
              {t.widget.code}
            </label>
            <button
              type="button"
              onClick={copy}
              disabled={!snippet}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50"
            >
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              <span aria-live="polite">{copied ? t.widget.copied : t.widget.copy}</span>
            </button>
          </div>
          <textarea
            id="widget-code"
            readOnly
            value={snippet}
            rows={7}
            spellCheck={false}
            className="scroller block w-full resize-none rounded-xl border border-transparent bg-[#0b0f19] p-4 font-mono text-xs leading-5 text-[#d5dbe7] dark:border-line dark:bg-canvas"
            onFocus={(e) => e.target.select()}
          />
        </div>

        <ul className="space-y-2 text-[13px] leading-6 text-ink-2">
          {t.widget.notes.map((note) => (
            <li key={note} className="flex gap-2.5">
              <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-ink-3" aria-hidden="true" />
              {note}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className={label}>{t.widget.preview}</p>
        <div className="flex min-h-80 items-center justify-center rounded-2xl border border-line bg-subtle bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] bg-size-[16px_16px] p-4 sm:p-6">
          {embedSrc ? (
            <iframe
              key={embedSrc}
              src={embedSrc}
              title={`${name} – WeatherNow`}
              width="100%"
              height={260}
              className="block w-full max-w-105 rounded-2xl"
              style={{ border: 0 }}
            />
          ) : (
            <div className="h-65 w-full max-w-105 animate-pulse rounded-2xl bg-surface" />
          )}
        </div>
      </div>
    </div>
  );
}
