"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const currentYear = () => new Date().getFullYear();

/**
 * The footer's copyright line. Most pages are cached until the next deployment
 * (climate, legal, widget), so the year they were rendered with can fall behind
 * at New Year; the browser swaps in the current one after hydration, without a
 * hydration mismatch.
 */
export default function Copyright({ text, year }: { text: string; year: number }) {
  const now = useSyncExternalStore(subscribe, currentYear, () => year);
  return (
    <p className="text-sm text-slate-400">
      {now === year ? text : text.replace(String(year), String(now))}
    </p>
  );
}
