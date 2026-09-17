import { IndianRupee, Link2, Upload } from "lucide-react";
import Link from "next/link";

const STEPS = [
  {
    Icon: Link2,
    title: "Link your account",
    description:
      "Connect your social profiles once to verify ownership of your channels.",
  },
  {
    Icon: Upload,
    title: "Submit content",
    description:
      "Post as usual, then submit the link. Views are tracked automatically.",
  },
  {
    Icon: IndianRupee,
    title: "Get paid",
    description:
      "Earn on every verified view, with payouts inside 48 hours of approval.",
  },
] as const;

/**
 * Server Component — the scroll reveal is pure CSS (`.reveal` in globals.css),
 * so this section ships no JavaScript.
 */
export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-t border-line bg-surface-1/40 py-20 sm:py-28"
    >
      <div className="container-page">
        <header className="reveal mb-14 max-w-2xl sm:mb-16">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Three steps to your first payout
          </h2>
        </header>

        <ol className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-8">
          {STEPS.map(({ Icon, title, description }, index) => (
            <li key={title} className="reveal group">
              {/* Rule + number, so the sequence reads without a drawn connector. */}
              <div className="flex items-center gap-3 border-t border-line-strong pt-5">
                <span className="card-icon h-9 w-9">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold tabular-nums text-text-tertiary">
                  Step {index + 1}
                </span>
              </div>

              <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-text-secondary">
                {description}
              </p>
            </li>
          ))}
        </ol>

        <div className="reveal mt-14">
          <Link
            href="/login"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-strong sm:w-auto"
          >
            Start earning now
          </Link>
        </div>
      </div>
    </section>
  );
}
