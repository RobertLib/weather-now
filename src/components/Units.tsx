"use client";

import { useUnits } from "@/hooks/useUnits";
import { useI18n } from "@/i18n/client";
import {
  convertSpeed,
  convertTemp,
  formatPrecip,
  formatPrecipValue,
  precipUnit,
  signed,
  speedUnit,
  tempUnit,
} from "@/lib/units";

/**
 * Temperatures and speeds inside server-rendered pages. The HTML carries the
 * metric value (what crawlers and first paint see); after hydration the
 * visitor's own unit preference takes over.
 */
export function Temp({ c, unit = false }: { c: number; unit?: boolean }) {
  const [units] = useUnits();
  return (
    <>
      {signed(Math.round(convertTemp(c, units)))}°{unit ? tempUnit(units).slice(1) : ""}
    </>
  );
}

export function Speed({ ms }: { ms: number }) {
  const [units] = useUnits();
  return (
    <>
      {Math.round(convertSpeed(ms, units))} {speedUnit(units)}
    </>
  );
}

/**
 * Precipitation, `total` for monthly sums (see `formatPrecip`). `bare` drops
 * the unit, for chart labels whose legend names it.
 */
export function Precip({ mm, total = false, bare = false }: { mm: number; total?: boolean; bare?: boolean }) {
  const [units] = useUnits();
  const { locale } = useI18n();
  return <>{(bare ? formatPrecipValue : formatPrecip)(mm, units, locale, total)}</>;
}

/** Just the unit, for column headers and legends: `mm` / `in`. */
export function PrecipUnit() {
  const [units] = useUnits();
  return <>{precipUnit(units)}</>;
}
