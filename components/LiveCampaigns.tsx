import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CampaignCard from "@/components/campaigns/CampaignCard";
import type { FeaturedCampaign } from "@/lib/featured-campaign";

/**
 * Real, currently-active campaigns on the marketing page.
 *
 * Shows the same card the dashboard uses, so what a visitor sees before signing
 * up is exactly what they get after. Cards are previews here — they link to
 * login rather than to a campaign page, which requires an account.
 */
export default function LiveCampaigns({
  campaigns,
}: {
  campaigns: FeaturedCampaign[];
}) {
  if (campaigns.length === 0) return null;

  return (
    <section id="campaigns" className="border-t border-line py-20 sm:py-28">
      <div className="container-page">
        <header className="reveal mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">Live campaigns</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Campaigns open right now
            </h2>
            <p className="mt-4 text-base leading-relaxed text-text-secondary sm:text-lg">
              Real briefs from real brands. Pick one, post your clip, and get
              paid for every verified view.
            </p>
          </div>

          <Link
            href="/login"
            className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-line-strong px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-white/[0.04]"
          >
            Browse all
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </header>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {campaigns.map((campaign) => (
            <li key={campaign.id} className="reveal">
              <CampaignCard campaign={campaign} href="/login" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
