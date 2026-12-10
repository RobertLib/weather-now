"use client";

import { HourlyPoint } from "@/types/weather";
import { useUnits } from "@/hooks/useUnits";
import TempChart from "./TempChart";

/** TempChart for server-rendered pages: picks up the visitor's units. */
export default function HourlyChart({ items, tz, step }: { items: HourlyPoint[]; tz: string; step: number }) {
  const [units] = useUnits();
  return <TempChart items={items} tz={tz} units={units} step={step} />;
}
