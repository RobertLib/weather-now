import { describe, expect, it } from "vitest";
import { tempColor, tempGradient, tempStops } from "@/lib/palette";

describe("tempColor", () => {
  it("returns a hex colour for any temperature", () => {
    for (const c of [-60, -25, -3.4, 0, 12.5, 21, 39.9, 55]) {
      expect(tempColor(c)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("clamps outside the scale", () => {
    expect(tempColor(-80)).toBe(tempColor(-25));
    expect(tempColor(70)).toBe(tempColor(40));
  });

  it("goes from cool to warm hues", () => {
    const blue = (hex: string) => parseInt(hex.slice(5, 7), 16);
    const red = (hex: string) => parseInt(hex.slice(1, 3), 16);
    expect(blue(tempColor(-10))).toBeGreaterThan(blue(tempColor(30)));
    expect(red(tempColor(30))).toBeGreaterThan(red(tempColor(-10)));
  });

  it("survives NaN", () => {
    expect(tempColor(Number.NaN)).toMatch(/^#/);
  });
});

describe("tempStops", () => {
  it("spans 0 to 1 and includes inner scale stops", () => {
    const stops = tempStops(-5, 25);
    expect(stops[0].offset).toBe(0);
    expect(stops[stops.length - 1].offset).toBe(1);
    expect(stops.length).toBeGreaterThan(2);
    for (let i = 1; i < stops.length; i++) expect(stops[i].offset).toBeGreaterThan(stops[i - 1].offset);
  });

  it("handles an empty range", () => {
    expect(tempStops(10, 10)).toHaveLength(2);
    expect(tempGradient(10, 10)).toContain("linear-gradient");
  });
});
