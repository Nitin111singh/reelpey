import { ArrowRight } from "lucide-react";
import Link from "next/link";

/** Proof points sit in one neutral row — the headline is the only focal point. */
const PROOF_POINTS = [
  { value: "5B+", label: "views delivered" },
  { value: "₹50L+", label: "paid to creators" },
  { value: "200+", label: "brand campaigns" },
] as const;

/**
 * Centred and deliberately short.
 *
 * The live campaigns grid sits immediately below and is the most persuasive
 * thing on the page, so the hero's job is to say what this is and get out of
 * the way — not to fill a viewport.
 */
export default function Hero() {
  return (
    <section className="relative overflow-hidden pb-16 pt-32 sm:pb-20 sm:pt-36">
      {/* A single soft light source behind the headline. */}
      <div className="aurora" aria-hidden="true">
        <span className="aurora-orb aurora-orb-center" />
      </div>

      <div className="container-page relative z-10">
        <div className="mx-auto max-w-4xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-text-secondary">
            <span
              className="h-1.5 w-1.5 rounded-full bg-brand-soft"
              aria-hidden="true"
            />
            5 billion+ organic views generated for brands
          </p>

          {/*
            The LCP element, and the only place a gradient appears in the page's
            typography. Server-rendered, so it paints with the HTML.
          */}
          {/*
            Sized to sit on a single line from `lg` up: at text-7xl the phrase
            overflowed a 3xl container and broke into a lopsided
            "Turning seconds / into sales". It still wraps naturally on phones.
          */}
          <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Turning seconds into <span className="gradient-text">sales</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-text-secondary">
            Join 60,000+ creators and explore campaigns from 200+ brands. Get
            paid for every verified view your short-form content generates.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/login"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-brand px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
            >
              Start earning
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <Link
              href="#campaign-request"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-line-strong px-7 text-sm font-semibold text-text-primary transition-colors hover:bg-white/[0.04]"
            >
              Launch a campaign
            </Link>
          </div>

          {/* Proof row — divided, not coloured. */}
          <dl className="mx-auto mt-14 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-8">
            {PROOF_POINTS.map(({ value, label }) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-bold tracking-tight text-white">
                  {value}
                </dd>
                <p aria-hidden="true" className="mt-1 text-xs text-text-tertiary">
                  {label}
                </p>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
