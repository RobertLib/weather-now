import { faqSchema } from "@/lib/schema";
import JsonLd from "./JsonLd";

/** Visible questions and answers with FAQPage markup generated from the same data. */
export default function Faq({ title, items }: { title: string; items: Array<[string, string]> }) {
  if (!items.length) return null;
  return (
    <section className="card p-5 sm:p-8">
      <JsonLd data={faqSchema(items)} />
      <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">{title}</h2>
      <dl className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
        {items.map(([q, a]) => (
          <div key={q}>
            <dt className="text-[15px] font-semibold text-ink">{q}</dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-ink-2">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
