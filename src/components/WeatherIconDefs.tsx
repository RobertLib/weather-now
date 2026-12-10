/**
 * Gradients shared by every `WeatherIcon` (and the logo) on the page, rendered
 * once in each root layout. Inline SVGs can reference `url(#id)` from anywhere
 * in the document, so the dozens of icons on a city or country page don't each
 * carry their own copy.
 *
 * Hidden with zero size rather than `display: none`, which would stop some
 * browsers from painting the gradients.
 */
export const ICON_GRADIENT = {
  sun: "wi-sun",
  ray: "wi-ray",
  glow: "wi-glow",
  moon: "wi-moon",
  cloud: "wi-cloud",
  cloudDark: "wi-cloud-dark",
  cloudBack: "wi-cloud-back",
  drop: "wi-drop",
  bolt: "wi-bolt",
  fog: "wi-fog",
  logo: "wn-logo",
} as const;

export default function WeatherIconDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <radialGradient id={ICON_GRADIENT.sun} cx="0.38" cy="0.34" r="0.72">
          <stop offset="0%" stopColor="#fff1a8" />
          <stop offset="45%" stopColor="#ffcf3f" />
          <stop offset="100%" stopColor="#ff9a1a" />
        </radialGradient>
        <linearGradient id={ICON_GRADIENT.ray} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd34d" />
          <stop offset="100%" stopColor="#ffa726" />
        </linearGradient>
        <radialGradient id={ICON_GRADIENT.glow}>
          <stop offset="0%" stopColor="#ffd25a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd25a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ICON_GRADIENT.moon} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fbf8ff" />
          <stop offset="100%" stopColor="#b9b2e6" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.cloud} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d5dde9" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.cloudBack} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3e9f2" />
          <stop offset="100%" stopColor="#a9b6c9" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.cloudDark} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b7c2d3" />
          <stop offset="100%" stopColor="#6f7d95" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.drop} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7cc2ff" />
          <stop offset="100%" stopColor="#2f78ee" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.bolt} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe680" />
          <stop offset="100%" stopColor="#ffab1f" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.fog} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c6cfdc" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#c6cfdc" />
          <stop offset="100%" stopColor="#c6cfdc" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={ICON_GRADIENT.logo} x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1f47d6" />
          <stop offset="0.55" stopColor="#2b5cf6" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
    </svg>
  );
}
