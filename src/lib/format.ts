import { INTL_LOCALE, Locale } from "@/i18n/config";

/**
 * Numbers in the page's language: `2.5` / `2,5`. Used on both sides of
 * hydration, so it goes through `Intl` with a fixed locale (never the
 * browser's own), which prints the same in Node and every browser.
 */
const cache = new Map<string, Intl.NumberFormat>();

export function formatNumber(value: number, locale: Locale, digits = 0): string {
  const key = `${locale}|${digits}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.NumberFormat(INTL_LOCALE[locale], {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      // Readings stay below 10 000, and grouping is where ICU versions differ
      // ("1013" vs "1 013" in Czech), which would break hydration.
      useGrouping: false,
    });
    cache.set(key, format);
  }
  // `+ 0` turns a negative zero into a plain one, which would print as "-0".
  return format.format(value + 0);
}

/**
 * A percentage, 0–100 in: `48%` in English, `48 %` in Czech (Czech puts a
 * space before the sign; a no-break one, so it never wraps onto its own line).
 */
export function formatPercent(percent: number, locale: Locale): string {
  const n = Math.round(percent);
  return locale === "cs" ? `${n} %` : `${n}%`;
}

/** A probability, 0–1 in, as a percentage (see `formatPercent`). */
export function formatChance(fraction: number, locale: Locale): string {
  return formatPercent(fraction * 100, locale);
}
