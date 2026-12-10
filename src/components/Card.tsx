import { ReactNode } from "react";

interface CardProps {
  title?: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  /** Top-right slot: a link, a legend or a control. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Extra classes for the body, e.g. to let a scroller bleed to the edges. */
  bodyClassName?: string;
  /** Entrance delay index for the staggered reveal; omit for no animation. */
  delay?: number;
  as?: "div" | "section" | "article";
  heading?: "h2" | "h3";
}

/** The standard panel: a quiet surface with an optional titled header. */
export default function Card({
  title,
  subtitle,
  icon,
  action,
  children,
  className = "",
  bodyClassName = "",
  delay,
  as: Tag = "section",
  heading: Heading = "h2",
}: CardProps) {
  return (
    <Tag
      className={`card p-5 sm:p-6 ${delay !== undefined ? "animate-enter" : ""} ${className}`}
      style={delay ? { animationDelay: `${delay * 60}ms` } : undefined}
    >
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 shrink-0 text-ink-3">{icon}</span>}
            <div className="min-w-0">
              {title && (
                <Heading className="text-[15px] leading-6 font-semibold tracking-[-0.01em] text-ink">{title}</Heading>
              )}
              {subtitle && <p className="text-[13px] leading-5 text-ink-3">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
