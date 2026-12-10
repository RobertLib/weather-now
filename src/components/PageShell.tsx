import { ReactNode } from "react";
import { CalendarDays, ChartSpline, Leaf, Sun, Thermometer, TrendingUp, type LucideIcon } from "lucide-react";

interface PageShellProps {
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  /** A wider column for tools (the widget builder) rather than prose. */
  wide?: boolean;
}

/** Shared frame for the static content pages: a readable column on a card. */
export default function PageShell({ title, lead, children, wide = false }: PageShellProps) {
  return (
    <div className={`mx-auto px-4 pt-10 pb-16 sm:px-6 sm:pt-16 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
      <header className="animate-enter">
        <h1 className="text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-5xl">
          {title}
        </h1>
        {lead && <p className="mt-4 max-w-2xl text-base leading-7 text-pretty text-ink-2 sm:text-lg sm:leading-8">{lead}</p>}
      </header>

      <div className="card animate-enter mt-8 p-6 sm:mt-10 sm:p-10" style={{ animationDelay: "60ms" }}>
        {children}
      </div>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="mt-10 border-t border-line pt-10 first:mt-0 first:border-t-0 first:pt-0">
      <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-[1.375rem]">{heading}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-7 text-ink-2">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3">
          <span className="mt-[0.7rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

const FEATURE_ICONS: Record<string, LucideIcon> = {
  thermometer: Thermometer,
  trend: TrendingUp,
  calendar: CalendarDays,
  leaf: Leaf,
  sun: Sun,
  climate: ChartSpline,
};

export function FeatureGrid({ features }: { features: Array<{ title: string; text: string; icon: keyof typeof FEATURE_ICONS }> }) {
  return (
    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {features.map((feature) => {
        const Icon = FEATURE_ICONS[feature.icon] ?? Sun;
        return (
          <div key={feature.title} className="rounded-2xl border border-line p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <h3 className="mt-3 font-medium text-ink">{feature.title}</h3>
            <p className="mt-1 text-sm leading-6 text-ink-2">{feature.text}</p>
          </div>
        );
      })}
    </div>
  );
}

/** Centered frame for error and not-found pages. */
export function StatusShell({
  title,
  text,
  art,
  children,
}: {
  title: string;
  text: string;
  art: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 pt-16 pb-24 text-center sm:pt-24">
      <span className="animate-enter flex h-24 w-24 items-center justify-center rounded-[1.75rem] border border-line bg-surface elev-2">
        {art}
      </span>
      <h1 className="animate-enter mt-8 text-3xl font-semibold tracking-[-0.035em] text-balance text-ink sm:text-4xl">{title}</h1>
      <p className="animate-enter mt-3 text-base leading-7 text-pretty text-ink-2">{text}</p>
      <div className="animate-enter mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong";
export const secondaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle";
