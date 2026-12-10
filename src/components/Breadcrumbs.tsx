import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Crumb, breadcrumbSchema } from "@/lib/schema";
import JsonLd from "./JsonLd";

/** Visible trail plus matching BreadcrumbList markup. The last crumb is the current page. */
export default function Breadcrumbs({ crumbs, label }: { crumbs: Crumb[]; label: string }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <nav aria-label={label} className="text-[13px] text-ink-3">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
          {crumbs.map((crumb, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={crumb.path} className="flex items-center gap-1">
                {last ? (
                  <span aria-current="page" className="font-medium text-ink-2">
                    {crumb.name}
                  </span>
                ) : (
                  <Link href={crumb.path} className="transition-colors hover:text-ink">
                    {crumb.name}
                  </Link>
                )}
                {!last && <ChevronRight className="h-3.5 w-3.5 text-line-strong" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
