import CountUp from "@/components/CountUp";

/**
 * Metrics are rendered as a typographic band, not as six coloured cards.
 * The numbers carry the emphasis; nothing else competes with them.
 */
const STATS = [
  { value: 150, suffix: "+", label: "Creators on the platform" },
  { value: 5, suffix: "B+", label: "Views generated" },
  { value: 50, suffix: "L+", label: "Paid out to creators" },
  { value: 200, suffix: "+", label: "Brand campaigns run" },
  { value: 48, suffix: "h", label: "Average payout time" },
  { value: 98, suffix: "%", label: "Submission approval rate" },
] as const;

export default function CreatorStats() {
  return (
    <section className="border-t border-line py-20 sm:py-28">
      <div className="container-page">
        <header className="reveal mb-12 max-w-2xl sm:mb-16">
          <p className="eyebrow">By the numbers</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built on results, not promises
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary sm:text-lg">
            Creators trust Reelpey to turn short-form content into a consistent
            income stream.
          </p>
        </header>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-y-12 lg:grid-cols-3 lg:gap-x-10">
          {STATS.map(({ value, suffix, label }) => (
            <div key={label} className="reveal border-l border-line pl-5">
              <dd className="text-4xl font-bold tracking-tight tabular-nums text-white sm:text-5xl">
                <CountUp to={value} />
                <span className="text-text-tertiary">{suffix}</span>
              </dd>
              <dt className="mt-2 text-sm leading-snug text-text-secondary">
                {label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
