export type ConditionKind =
  | "clear"
  | "partly"
  | "clouds"
  | "drizzle"
  | "rain"
  | "thunder"
  | "snow"
  | "fog";

/**
 * Map a WMO weather interpretation code (as used by Open-Meteo) to one of the
 * eight visual conditions the artwork and sky scenes know how to draw.
 */
export function conditionKind(code: number): ConditionKind {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "clouds";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "thunder";
  return "clouds";
}

/** Codes that mean something is falling from the sky. */
export function isWet(code: number): boolean {
  const kind = conditionKind(code);
  return kind === "drizzle" || kind === "rain" || kind === "thunder" || kind === "snow";
}

export interface SkyTheme {
  kind: ConditionKind;
  night: boolean;
  /**
   * Sky colours, deep → light. The deep end sits behind the text (white text
   * keeps at least 4.5:1 there), the light end where the artwork glows.
   */
  stops: [string, string, string];
  /** Colour of the sun or moon halo. */
  glow: string;
}

type Palette = Omit<SkyTheme, "kind" | "night">;

const DAY: Record<ConditionKind, Palette> = {
  clear: { stops: ["#0b44c2", "#2668e0", "#5fa4f2"], glow: "#ffd76a" },
  partly: { stops: ["#1a49ad", "#3569cc", "#7aa3e2"], glow: "#ffe08a" },
  clouds: { stops: ["#334158", "#4f5f7d", "#8494ae"], glow: "#e6ecf5" },
  drizzle: { stops: ["#26405c", "#3b5d80", "#7193b3"], glow: "#cfe0f0" },
  rain: { stops: ["#172f4c", "#284a72", "#5579a3"], glow: "#b9d2ec" },
  thunder: { stops: ["#1f174a", "#382a7c", "#6a5bb4"], glow: "#c9b8ff" },
  snow: { stops: ["#334d70", "#56769c", "#a9bfd8"], glow: "#ffffff" },
  fog: { stops: ["#3f4855", "#5f6a7a", "#9aa3b0"], glow: "#eef1f5" },
};

const NIGHT: Record<ConditionKind, Palette> = {
  clear: { stops: ["#060a1c", "#121a40", "#2a3571"], glow: "#dfe6ff" },
  partly: { stops: ["#080d22", "#172048", "#34407a"], glow: "#d8e0ff" },
  clouds: { stops: ["#0b1019", "#1a2230", "#36415a"], glow: "#aab6cc" },
  drizzle: { stops: ["#08101b", "#152335", "#2d4560"], glow: "#9fb6d4" },
  rain: { stops: ["#070e19", "#122035", "#2a4466"], glow: "#93add0" },
  thunder: { stops: ["#09061c", "#1c133d", "#3b2a6b"], glow: "#b9a6ff" },
  snow: { stops: ["#0c1320", "#202d44", "#43577a"], glow: "#e6efff" },
  fog: { stops: ["#0e1218", "#212833", "#46505e"], glow: "#b8c1cc" },
};

export function skyTheme(kind: ConditionKind, night: boolean): SkyTheme {
  return { kind, night, ...(night ? NIGHT : DAY)[kind] };
}

export function themeForCode(code: number, isDay: boolean): SkyTheme {
  return skyTheme(conditionKind(code), !isDay);
}

export const DEFAULT_THEME = skyTheme("partly", false);

/** The sky as a layered CSS background: a diagonal wash plus a halo where the sun or moon sits. */
export function skyBackground(theme: SkyTheme): string {
  const [deep, mid, light] = theme.stops;
  return [
    `radial-gradient(120% 90% at 88% 0%, ${light} 0%, transparent 60%)`,
    `linear-gradient(200deg, ${mid} 0%, ${deep} 72%)`,
  ].join(", ");
}
