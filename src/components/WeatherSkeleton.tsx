/** Layout-matched placeholder shown while the first forecast loads. */
export default function WeatherSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4 sm:space-y-5" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>

      <Block className="h-[23rem] rounded-card sm:h-[25rem]" strong />
      <Block className="h-64 rounded-card" />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <Block className="h-[28rem] rounded-card lg:col-span-2" />
        <Block className="h-[28rem] rounded-card" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Block key={i} className="h-44 rounded-card" />
        ))}
      </div>
    </div>
  );
}

function Block({ className = "", strong = false }: { className?: string; strong?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden border border-line ${strong ? "bg-line/60" : "bg-surface"} ${className}`}
      aria-hidden="true"
    >
      <div className="animate-shimmer absolute inset-0 bg-linear-to-r from-transparent via-ink/[0.04] to-transparent" />
    </div>
  );
}
