"use client";

import { Activity } from "lucide-react";
import { ActivityScore } from "@/lib/insights";
import { useI18n } from "@/i18n/client";
import Card from "./Card";

function scoreColor(score: number): string {
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#84cc16";
  if (score >= 40) return "#f59e0b";
  if (score >= 20) return "#f97316";
  return "#ef4444";
}

interface ActivityCardProps {
  scores: ActivityScore[];
  delay?: number;
}

/** Playful "how good is today for…" ratings — the reason to come back daily. */
export default function ActivityCard({ scores, delay }: ActivityCardProps) {
  const { t } = useI18n();
  const best = scores.reduce((a, b) => (b.score > a.score ? b : a));

  return (
    <Card
      title={t.activities.title}
      subtitle={t.activities.winner(t.activities.labels[best.id], best.emoji)}
      icon={<Activity className="h-4 w-4" aria-hidden="true" />}
      delay={delay}
    >
      <ul className="space-y-3">
        {scores.map((item) => (
          <li key={item.id} className="grid grid-cols-[1.75rem_minmax(0,6.5rem)_1fr_auto] items-center gap-3">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-subtle text-[15px]" aria-hidden="true">
              {item.emoji}
            </span>
            <span className="truncate text-[13px] font-medium text-ink">{t.activities.labels[item.id]}</span>
            <span className="relative h-1.5 rounded-full bg-subtle dark:bg-line" aria-hidden="true">
              <span
                className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out"
                style={{ width: `${Math.max(4, item.score)}%`, backgroundColor: scoreColor(item.score) }}
              />
            </span>
            {/* The bar carries the colour; the verdict stays plain text for contrast. */}
            <span className="w-[4.5rem] text-right text-xs font-medium text-ink-2">
              {t.activities.verdicts[item.level]}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-ink-3">{t.activities.note}</p>
    </Card>
  );
}
