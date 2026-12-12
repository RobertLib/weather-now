import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n";
import { LOCALES } from "@/i18n/config";
import { PLACES, getCountry } from "@/lib/places";
import { CITY_VIEWS } from "@/lib/routes";
import { TITLE_MAX, fitTitle } from "@/lib/seo";

describe("fitTitle", () => {
  it("keeps the suffix while the longest candidate fits", () => {
    expect(fitTitle(["Prague Weather Forecast", "Prague"], " | Czechia")).toBe("Prague Weather Forecast | Czechia");
  });

  it("drops the suffix before shortening the title", () => {
    const long = "x".repeat(TITLE_MAX - 5);
    expect(fitTitle([long, "short"], " | Czechia")).toBe(long);
  });

  it("falls back to the shortest candidate", () => {
    const tooLong = "x".repeat(TITLE_MAX + 1);
    expect(fitTitle([tooLong + "x", tooLong])).toBe(tooLong);
  });
});

describe.each(LOCALES)("city page snippets in %s", (locale) => {
  const t = getDictionary(locale);
  const pages = PLACES.map((place) => ({ name: place[locale], suffix: ` | ${getCountry(place.cc)![locale]}` }));

  it("fit every title into the length search results show", () => {
    for (const { name, suffix } of pages) {
      for (const view of CITY_VIEWS) {
        const titles =
          view === "climate"
            ? [t.city.meta.climate(name), ...Array.from({ length: 12 }, (_, m) => t.city.meta.month(name, m))]
            : [t.city.meta[view](name)];
        for (const candidates of titles) expect(fitTitle(candidates, suffix).length).toBeLessThanOrEqual(TITLE_MAX);
      }
    }
  });

  it("keep forecast descriptions between 110 and 160 characters", () => {
    for (const { name } of pages) {
      for (const view of CITY_VIEWS) {
        if (view === "climate") continue;
        const length = t.city.desc[view](name).length;
        expect(length, `${view}: ${name}`).toBeGreaterThanOrEqual(110);
        expect(length, `${view}: ${name}`).toBeLessThanOrEqual(160);
      }
    }
  });
});
