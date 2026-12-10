"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { homePath } from "@/lib/routes";
import { StatusShell, primaryButton, secondaryButton } from "@/components/PageShell";
import WeatherIcon from "@/components/WeatherIcon";

/** Fallback for unexpected rendering errors inside one language tree. */
export default function ErrorView({
  locale,
  error,
  retry,
}: {
  locale: Locale;
  error: unknown;
  retry: () => void;
}) {
  const t = getDictionary(locale);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusShell title={t.errors.errorTitle} text={t.errors.errorText} art={<WeatherIcon code={95} className="h-16 w-16" />}>
      <button type="button" onClick={() => retry()} className={primaryButton}>
        {t.common.retry}
      </button>
      <Link href={homePath(locale)} className={secondaryButton}>
        {t.errors.backHome}
      </Link>
    </StatusShell>
  );
}
