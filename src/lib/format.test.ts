import { describe, expect, it } from "vitest";
import { formatChance, formatNumber, formatPercent } from "@/lib/format";
import { formatPrecip, formatPrecipValue, formatPressure } from "@/lib/units";

const NBSP = " ";

describe("formatNumber", () => {
  it("uses the page language's decimal separator", () => {
    expect(formatNumber(2.54, "en", 1)).toBe("2.5");
    expect(formatNumber(2.54, "cs", 1)).toBe("2,5");
    expect(formatNumber(8, "cs", 1)).toBe("8,0");
  });

  it("never prints a negative zero", () => {
    expect(formatNumber(-0, "en")).toBe("0");
  });
});

describe("formatPercent", () => {
  it("puts a no-break space before the sign in Czech only", () => {
    expect(formatPercent(48.4, "en")).toBe("48%");
    expect(formatPercent(48.4, "cs")).toBe(`48${NBSP}%`);
    expect(formatChance(0.9, "cs")).toBe(`90${NBSP}%`);
  });
});

describe("formatPrecip", () => {
  it("shows millimetres with the page's decimal separator", () => {
    expect(formatPrecip(2.5, "metric", "cs")).toBe(`2,5${NBSP}mm`);
    expect(formatPrecip(52.4, "metric", "en", true)).toBe(`52${NBSP}mm`);
  });

  it("converts to inches with one more decimal for imperial units", () => {
    expect(formatPrecip(2.54, "imperial", "en")).toBe(`0.10${NBSP}in`);
    expect(formatPrecipValue(50.8, "imperial", "en", true)).toBe("2.0");
  });
});

describe("formatPressure", () => {
  it("prints inches of mercury in the page language", () => {
    expect(formatPressure(1013.25, "imperial", "cs")).toBe("29,92");
    expect(formatPressure(1013.25, "metric", "cs")).toBe("1013");
  });
});
