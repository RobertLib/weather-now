"use client";

import { useId } from "react";
import { ConditionKind, conditionKind } from "@/lib/conditions";
import { ICON_GRADIENT } from "./WeatherIconDefs";

interface WeatherIconProps {
  /** WMO weather code. */
  code: number;
  /** Draw the moon instead of the sun. */
  night?: boolean;
  className?: string;
  /** Turn off the internal animations for dense lists. */
  animated?: boolean;
  title?: string;
}

const g = (id: string) => `url(#${id})`;

/**
 * Multicolour weather glyphs drawn as vectors: they scale to any size, read
 * on light, dark and sky backgrounds alike, and move a little when animated.
 * The gradients live in `WeatherIconDefs`, which every root layout renders once.
 */
export default function WeatherIcon({
  code,
  night = false,
  className = "h-16 w-16",
  animated = true,
  title,
}: WeatherIconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 64 64"
      className={`overflow-visible ${className}`}
      role="img"
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {scene(conditionKind(code), night, uid, animated)}
    </svg>
  );
}

function scene(kind: ConditionKind, night: boolean, uid: string, animated: boolean) {
  switch (kind) {
    case "clear":
      return night ? (
        <>
          <Moon uid={uid} cx={30} cy={33} r={17} />
          <Sparkle x={49} y={15} s={4.2} animated={animated} delay={0} />
          <Sparkle x={53} y={30} s={2.6} animated={animated} delay={1.3} />
        </>
      ) : (
        <Sun cx={32} cy={32} r={13} animated={animated} />
      );

    case "partly":
      return (
        <>
          {night ? (
            <>
              <Moon uid={uid} cx={40} cy={22} r={12.5} />
              <Sparkle x={16} y={12} s={3.2} animated={animated} delay={0.6} />
            </>
          ) : (
            <Sun cx={41} cy={22} r={10} animated={animated} compact />
          )}
          <Cloud x={2} y={24} s={1.02} />
        </>
      );

    case "clouds":
      return (
        <>
          <Cloud x={20} y={10} s={0.74} tone="back" />
          <Cloud x={3} y={21} s={1.06} animated={animated} />
        </>
      );

    case "fog":
      return (
        <>
          <Cloud x={8} y={6} s={0.98} />
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={8 + (i % 2) * 6}
              y={42 + i * 7}
              width={48 - (i % 2) * 12}
              height="4"
              rx="2"
              fill={g(ICON_GRADIENT.fog)}
              className={animated ? "animate-bob" : undefined}
              style={animated ? { animationDelay: `${i * -2}s`, animationDuration: "5s" } : undefined}
            />
          ))}
        </>
      );

    case "drizzle":
    case "rain": {
      const heavy = kind === "rain";
      const xs = heavy ? [17, 27, 37, 47] : [21, 33, 45];
      return (
        <>
          <Cloud x={4} y={6} s={1.06} tone={heavy ? "dark" : "light"} />
          {xs.map((x, i) => (
            <Drop key={x} x={x} y={heavy ? 43 + (i % 2) * 5 : 45 + (i % 2) * 4} small={!heavy} animated={animated} delay={i * 0.3} />
          ))}
        </>
      );
    }

    case "thunder":
      return (
        <>
          <Cloud x={4} y={5} s={1.06} tone="dark" />
          <path
            d="M34 32 L24.5 46.5 H32 L28.5 59 L41.5 42.5 H34 L38.5 32 Z"
            fill={g(ICON_GRADIENT.bolt)}
            stroke="#f59e0b"
            strokeWidth="0.75"
            strokeLinejoin="round"
            className={animated ? "animate-flicker" : undefined}
          />
          <Drop x={16} y={45} animated={animated} delay={0.2} />
          <Drop x={50} y={47} animated={animated} delay={0.7} />
        </>
      );

    case "snow":
      return (
        <>
          <Cloud x={4} y={6} s={1.06} />
          {[
            [19, 47],
            [33, 53],
            [47, 46],
          ].map(([x, y], i) => (
            <Flake key={x} x={x} y={y} animated={animated} delay={i * 0.8} />
          ))}
        </>
      );
  }
}

function Sun({ cx, cy, r, animated, compact = false }: { cx: number; cy: number; r: number; animated: boolean; compact?: boolean }) {
  const inner = r + (compact ? 4 : 5);
  const outer = r + (compact ? 8 : 10);
  return (
    <g>
      <circle cx={cx} cy={cy} r={outer + 4} fill={g(ICON_GRADIENT.glow)} />
      <g
        className={animated ? "animate-spin-slow" : undefined}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
        stroke={g(ICON_GRADIENT.ray)}
        strokeWidth={compact ? 2.6 : 3.2}
        strokeLinecap="round"
      >
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          // Rounded: trig results can differ in the last digits between the
          // server's and the browser's engine, and the markup must match.
          return (
            <line
              key={i}
              x1={round2(cx + Math.cos(a) * inner)}
              y1={round2(cy + Math.sin(a) * inner)}
              x2={round2(cx + Math.cos(a) * outer)}
              y2={round2(cy + Math.sin(a) * outer)}
            />
          );
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill={g(ICON_GRADIENT.sun)} />
    </g>
  );
}

function Moon({ uid, cx, cy, r }: { uid: string; cx: number; cy: number; r: number }) {
  const mask = `${uid}-moon`;
  return (
    <g>
      <mask id={mask}>
        <rect width="64" height="64" fill="black" />
        <circle cx={cx} cy={cy} r={r} fill="white" />
        <circle cx={cx + r * 0.58} cy={cy - r * 0.42} r={r * 0.86} fill="black" />
      </mask>
      <circle cx={cx} cy={cy} r={r} fill={g(ICON_GRADIENT.moon)} mask={`url(#${mask})`} />
    </g>
  );
}

/** A four-pointed star with concave sides. */
function Sparkle({ x, y, s, animated, delay }: { x: number; y: number; s: number; animated: boolean; delay: number }) {
  return (
    <path
      d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`}
      fill="#fff4c2"
      className={animated ? "animate-twinkle" : undefined}
      style={animated ? { animationDelay: `${delay}s` } : undefined}
    />
  );
}

/** One continuous cloud outline (about 43 × 30 units), so a single gradient covers it. */
const CLOUD = "M12.5 32A9.5 9.5 0 0 1 11 13.1A12.5 12.5 0 0 1 34.8 10.2A11.2 11.2 0 1 1 37.5 32Z";

function Cloud({
  x,
  y,
  s = 1,
  tone = "light",
  animated = false,
}: {
  x: number;
  y: number;
  s?: number;
  tone?: "light" | "dark" | "back";
  animated?: boolean;
}) {
  const fill = tone === "dark" ? ICON_GRADIENT.cloudDark : tone === "back" ? ICON_GRADIENT.cloudBack : ICON_GRADIENT.cloud;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={animated ? "animate-bob" : undefined}>
        <path d={CLOUD} fill={g(fill)} stroke="#64748b" strokeOpacity={tone === "light" ? 0.24 : 0.12} strokeWidth="0.8" />
      </g>
    </g>
  );
}

function Drop({
  x,
  y,
  small = false,
  animated,
  delay,
}: {
  x: number;
  y: number;
  small?: boolean;
  animated: boolean;
  delay: number;
}) {
  const h = small ? 7 : 9.5;
  const w = small ? 2.4 : 3;
  return (
    <g transform={`rotate(14 ${x} ${y})`}>
      <path
        d={`M${x} ${y} C${x} ${y} ${x - w} ${y + h * 0.5} ${x - w} ${y + h * 0.72} A${w} ${w} 0 0 0 ${x + w} ${y + h * 0.72} C${x + w} ${y + h * 0.5} ${x} ${y} ${x} ${y} Z`}
        fill={g(ICON_GRADIENT.drop)}
        className={animated ? "animate-bob" : undefined}
        style={animated ? { animationDelay: `${delay}s`, animationDuration: "1.8s" } : undefined}
      />
    </g>
  );
}

function Flake({ x, y, animated, delay }: { x: number; y: number; animated: boolean; delay: number }) {
  return (
    <g
      className={animated ? "animate-bob" : undefined}
      style={animated ? { animationDelay: `${delay}s`, animationDuration: "3.4s" } : undefined}
    >
      <g transform={`translate(${x} ${y})`} stroke="#6fb3f7" strokeWidth="2" strokeLinecap="round">
        <line x1="0" y1="-5" x2="0" y2="5" />
        <line x1="-4.33" y1="-2.5" x2="4.33" y2="2.5" />
        <line x1="-4.33" y1="2.5" x2="4.33" y2="-2.5" />
      </g>
    </g>
  );
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
