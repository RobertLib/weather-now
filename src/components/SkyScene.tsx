import { SkyTheme, skyBackground } from "@/lib/conditions";

/**
 * Deterministic pseudo-random in [0,1) so the server and client render the
 * exact same particle layout (Math.random would trip hydration).
 */
function rand(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  // Math.sin may differ in the last bits between JS engines (server V8 vs the
  // visitor's browser); rounding keeps the printed style values identical.
  return Math.round((x - Math.floor(x)) * 1e4) / 1e4;
}

/** Film grain that keeps the large gradients from banding. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * The live sky behind the current-conditions card: colour, light, clouds and
 * whatever is falling, all drawn for the conditions and time of day. It fills
 * its (positioned, clipped) parent and never captures the pointer.
 */
export default function SkyScene({ theme, compact = false }: { theme: SkyTheme; compact?: boolean }) {
  const { kind, night, glow } = theme;
  const raining = kind === "rain" || kind === "drizzle" || kind === "thunder";
  const overcast = kind !== "clear";
  const starry = night && (kind === "clear" || kind === "partly");
  const scale = compact ? 0.5 : 1;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: skyBackground(theme) }} />

      {/* Sun or moon light, from the top-right corner. */}
      <div
        className="absolute -top-1/3 -right-1/4 aspect-square w-[85%] rounded-full opacity-70"
        style={{
          background: `radial-gradient(circle, ${glow}${night ? "40" : "66"} 0%, ${glow}1f 35%, transparent 68%)`,
        }}
      />

      {starry &&
        Array.from({ length: Math.round(46 * scale) }, (_, i) => {
          const size = 1 + rand(i + 7) * 1.6;
          return (
            <span
              key={`s${i}`}
              className="animate-twinkle absolute rounded-full bg-white"
              style={{
                left: `${rand(i + 1) * 100}%`,
                top: `${rand(i + 31) * 70}%`,
                width: size,
                height: size,
                animationDelay: `${rand(i + 61) * 4}s`,
                animationDuration: `${3 + rand(i + 91) * 4}s`,
              }}
            />
          );
        })}

      {overcast && (
        <div className="absolute inset-0">
          {Array.from({ length: kind === "partly" ? 3 : 5 }, (_, i) => (
            <div
              key={`c${i}`}
              className="animate-drift absolute rounded-full blur-2xl"
              style={{
                left: `${-15 + rand(i + 3) * 80}%`,
                top: `${-10 + rand(i + 17) * 55}%`,
                width: `${40 + rand(i + 23) * 35}%`,
                height: `${28 + rand(i + 29) * 20}%`,
                background: night
                  ? `rgba(148, 163, 184, ${kind === "partly" ? 0.12 : 0.18})`
                  : `rgba(255, 255, 255, ${kind === "fog" ? 0.2 : kind === "partly" ? 0.14 : 0.12})`,
                animationDelay: `${i * -17}s`,
                animationDuration: `${60 + i * 14}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Rain, snow and lightning only make sense in motion. With reduced
          motion their animations end at once and the layers would freeze
          mid-air, so they are hidden instead. */}
      {raining && (
        <div className="absolute inset-0 motion-reduce:hidden">
          {Array.from({ length: Math.round((kind === "drizzle" ? 26 : 48) * scale) }, (_, i) => (
            <span
              key={`r${i}`}
              className="animate-fall absolute top-0 w-px rounded-full"
              style={{
                left: `${rand(i + 5) * 110}%`,
                height: `${(kind === "drizzle" ? 10 : 18) + rand(i + 13) * 14}px`,
                background: "linear-gradient(to bottom, rgba(255,255,255,0), rgba(214,230,255,0.75))",
                animationDelay: `${rand(i + 37) * 1.4}s`,
                animationDuration: `${(kind === "drizzle" ? 1.3 : 0.75) + rand(i + 53) * 0.45}s`,
              }}
            />
          ))}
        </div>
      )}

      {kind === "snow" && (
        <div className="absolute inset-0 motion-reduce:hidden">
          {Array.from({ length: Math.round(40 * scale) }, (_, i) => {
            const size = 2.5 + rand(i + 11) * 3.5;
            return (
              <span
                key={`f${i}`}
                className="animate-flurry absolute top-0 rounded-full bg-white/90"
                style={{
                  left: `${rand(i + 2) * 100}%`,
                  width: size,
                  height: size,
                  animationDelay: `${rand(i + 43) * 9}s`,
                  animationDuration: `${7 + rand(i + 71) * 8}s`,
                }}
              />
            );
          })}
        </div>
      )}

      {kind === "thunder" && <div className="animate-flash absolute inset-0 bg-indigo-100/50 motion-reduce:hidden" />}

      {/* Grain, then scrims under the text (left and bottom) in the sky's own
          deep colour, so the white type stays readable however bright the
          clouds and glow get. */}
      <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(90deg, ${theme.stops[0]}d9 0%, ${theme.stops[0]}80 40%, transparent 72%)` }}
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/30 via-black/5 to-transparent" />
    </div>
  );
}
