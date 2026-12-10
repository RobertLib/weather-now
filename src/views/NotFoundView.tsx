import Link from "next/link";
import { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { homePath } from "@/lib/routes";
import { StatusShell, primaryButton } from "@/components/PageShell";
import WeatherIcon from "@/components/WeatherIcon";

export default function NotFoundView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <StatusShell title={t.errors.notFoundTitle} text={t.errors.notFoundText} art={<WeatherIcon code={45} className="h-16 w-16" />}>
      <Link href={homePath(locale)} className={primaryButton}>
        {t.errors.backHome}
      </Link>
    </StatusShell>
  );
}
