import { ICON_GRADIENT } from "./WeatherIconDefs";

/**
 * The brand mark: a sun rising over the horizon, on the brand gradient.
 * `scripts/generate-icons.mjs` draws the same artwork (×16) for the favicon
 * and app icons; change both together.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {/* The gradient lives in WeatherIconDefs, rendered once per page. */}
      <rect width="32" height="32" rx="9" fill={`url(#${ICON_GRADIENT.logo})`} />
      <path d="M9.6 15.8a6.4 6.4 0 0 1 12.8 0z" fill="#ffd76a" />
      <rect x="6" y="17.4" width="20" height="2.2" rx="1.1" fill="#fff" />
      <rect x="10" y="21.4" width="12" height="2.2" rx="1.1" fill="#fff" opacity="0.6" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`text-[17px] font-semibold tracking-[-0.02em] text-ink ${className}`}>
      Weather<span className="text-accent">Now</span>
    </span>
  );
}
