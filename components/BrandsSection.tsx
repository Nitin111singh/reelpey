import {
  BadgeIndianRupee,
  BarChart3,
  Rocket,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";

/**
 * Note on colour: every perk uses the same neutral icon chip. An earlier pass
 * gave each card its own accent (emerald, amber, pink, orange…) which made a
 * grid of eight read as a swatch palette rather than a product.
 */
const PERKS = [
  {
    Icon: ShieldCheck,
    title: "Pay only for verified views",
    desc: "Every view is validated. You never pay for bots, inflated impressions, or wasted reach.",
  },
  {
    Icon: TrendingUp,
    title: "Higher ROI than Instagram ads",
    desc: "Organic short-form content outperforms paid placements at a fraction of the cost.",
  },
  {
    Icon: Zap,
    title: "No wasted ad spend",
    desc: "Budget goes directly to creators delivering results — not to auction algorithms.",
  },
  {
    Icon: Target,
    title: "Targeted audience reach",
    desc: "Creators are matched to your niche, so your brand lands in front of the right community.",
  },
  {
    Icon: Users,
    title: "Creators drive real attention",
    desc: "60K+ creators turn your product into content people actually watch, share, and act on.",
  },
  {
    Icon: BarChart3,
    title: "Performance over impressions",
    desc: "We track clicks, retention, and verified views — not vanity metrics.",
  },
  {
    Icon: Rocket,
    title: "Scale campaigns efficiently",
    desc: "Spin up a campaign within hours and scale reach without growing your team.",
  },
  {
    Icon: BadgeIndianRupee,
    title: "Cheaper than Meta ads",
    desc: "More views per rupee than any paid social platform — with better brand recall.",
  },
] as const;

export default function BrandsSection() {
  return (
    <section id="for-brands" className="border-t border-line py-20 sm:py-28">
      <div className="container-page">
        <header className="reveal mb-12 max-w-2xl sm:mb-14">
          <p className="eyebrow">For brands</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Why brands choose Reelpey
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text-secondary sm:text-lg">
            Stop burning budget on ads that get scrolled past. Let 60,000+
            creators put your brand in front of audiences that actually care.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map(({ Icon, title, desc }) => (
            /*
              A hairline grid rather than eight floating cards: the 1px gap over
              a line-coloured background draws the dividers, so the block reads
              as one table of capabilities.
            */
            <li
              key={title}
              className="group bg-surface-2 p-6 transition-colors duration-200 hover:bg-surface-3"
            >
              <span className="card-icon">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[15px] font-semibold leading-snug text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                {desc}
              </p>
            </li>
          ))}
        </ul>

        <div className="reveal mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Link
            href="#campaign-request"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-strong sm:w-auto"
          >
            Launch your campaign
          </Link>
          <p className="text-sm text-text-tertiary">
            No upfront fees. Go live within hours.
          </p>
        </div>
      </div>
    </section>
  );
}
