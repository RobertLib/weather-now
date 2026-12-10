"use client";

import { Clock, Droplets, Lightbulb, Shirt, Snowflake, Sun, Thermometer, Umbrella, Wind } from "lucide-react";
import { Insight, InsightTone } from "@/lib/insights";
import { useI18n } from "@/i18n/client";
import Card from "./Card";

const ICONS = {
  shirt: Shirt,
  umbrella: Umbrella,
  sun: Sun,
  wind: Wind,
  snow: Snowflake,
  thermometer: Thermometer,
  clock: Clock,
  droplets: Droplets,
} as const;

const TONES: Record<InsightTone, string> = {
  good: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  info: "bg-accent-soft text-accent",
  warn: "bg-amber-500/14 text-amber-700 dark:text-amber-300",
  alert: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
};

interface InsightsCardProps {
  insights: Insight[];
  delay?: number;
}

export default function InsightsCard({ insights, delay }: InsightsCardProps) {
  const { t } = useI18n();
  if (!insights.length) return null;

  return (
    <Card
      title={t.insights.title}
      subtitle={t.insights.subtitle}
      icon={<Lightbulb className="h-4 w-4" aria-hidden="true" />}
      delay={delay}
    >
      <ul className="space-y-4">
        {insights.map((insight) => {
          const Icon = ICONS[insight.icon];
          return (
            <li key={insight.id} className="flex gap-3">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[insight.tone]}`}>
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{insight.title}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{insight.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
