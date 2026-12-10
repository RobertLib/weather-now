"use client";

import { useParams } from "next/navigation";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

/**
 * Shown inside the iframe when a widget that was never rendered can't be
 * (Open-Meteo down). Cached widgets keep their last good version instead.
 */
export default function EmbedError({ retry }: { error: unknown; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getDictionary(isLocale(lang) ? lang : DEFAULT_LOCALE);

  return (
    <div className="flex h-65 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-4 text-center text-ink">
      <p className="text-sm text-ink-2">{t.errors.generic}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="h-8 rounded-lg bg-accent px-3.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong"
      >
        {t.common.retry}
      </button>
    </div>
  );
}
