"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { UnitSystem } from "@/lib/units";
import { useTheme } from "@/hooks/useTheme";
import { useUnits } from "@/hooks/useUnits";
import { useI18n } from "@/i18n/client";

const track = "inline-flex items-center gap-0.5 rounded-full bg-subtle p-0.5 ring-1 ring-line ring-inset";
const option = "grid h-7 place-items-center rounded-full text-xs font-semibold transition-colors";
const on = "bg-surface text-ink shadow-sm ring-1 ring-line dark:bg-line-strong dark:ring-transparent";
const off = "text-ink-3 hover:text-ink";

/** °C/km-h vs °F/mph, shared by every page through localStorage. */
export function UnitToggle() {
  const { t } = useI18n();
  const [units, setUnits] = useUnits();
  return (
    <div className={track} role="group" aria-label={t.common.units}>
      {(["metric", "imperial"] as UnitSystem[]).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setUnits(value)}
          aria-pressed={units === value}
          className={`${option} min-w-9 px-2 ${units === value ? on : off}`}
        >
          {value === "metric" ? "°C" : "°F"}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  const { preference, setPreference } = useTheme();
  const options = [
    { value: "light", label: t.common.themeLight, Icon: Sun },
    { value: "dark", label: t.common.themeDark, Icon: Moon },
    { value: "system", label: t.common.themeSystem, Icon: Monitor },
  ] as const;

  return (
    <div className={track} role="group" aria-label={t.common.theme}>
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setPreference(value)}
          aria-pressed={preference === value}
          aria-label={label}
          title={label}
          className={`${option} w-7 ${preference === value ? on : off}`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
