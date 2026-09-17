import Link from "next/link";
import { Film } from "lucide-react";
import PlatformIcons from "@/components/icons/PlatformIcons";

export interface CampaignCardData {
  id: string;
  name: string;
  image: string | null;
  platforms: string[];
  /** Payout per 1M verified views. */
  feePerCreator: number;
  maxEarningPerPostPerCreator: number;
  completionPercentage: number;
}

interface CampaignCardProps {
  campaign: CampaignCardData;
  /** Where the card links to. Omit to render a non-interactive preview. */
  href?: string;
  /** Secondary action rendered under the figures (e.g. a Submit link). */
  action?: React.ReactNode;
}

function inr(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

/**
 * The campaign card, used on the marketing homepage and in the creator
 * dashboard so both show the same thing.
 *
 * Laid out horizontally — square thumbnail, then title, platforms and figures —
 * rather than as a tall image-on-top card. Dense rows are easier to scan when
 * comparing rates across a list, and the same structure works unchanged from
 * 320px up to a four-column desktop grid, so there's no separate mobile layout
 * to keep in sync.
 *
 * The progress rail sits flush against the bottom edge, so a row of cards reads
 * as a set of gauges at a glance.
 */
export default function CampaignCard({
  campaign,
  href,
  action,
}: CampaignCardProps) {
  const {
    name,
    image,
    platforms,
    feePerCreator,
    maxEarningPerPostPerCreator,
    completionPercentage,
  } = campaign;

  const progress = Math.min(Math.max(completionPercentage, 0), 100);

  /*
   * The rail is a budget gauge, so its colour carries meaning rather than
   * decoration: green while there's room to earn, amber once the campaign is
   * nearly filled and a creator should hurry, and muted when it's done.
   */
  const railTone =
    progress >= 100
      ? "rail-done"
      : progress >= 80
        ? "rail-amber"
        : "rail-green";

  const textTone =
    progress >= 100
      ? "text-text-tertiary"
      : progress >= 80
        ? "text-amber-400"
        : "text-emerald-400";

  return (
    <article
      /* h-full so cards in a row match height when a title wraps to two
         lines; mt-auto on the figures then keeps every footer aligned. */
      className={`group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface-2 transition-colors duration-200 ${
        href
          ? "hover:border-line-strong hover:bg-surface-3 focus-within:border-brand/50"
          : ""
      }`}
    >
      <div className="flex items-center gap-3 p-3.5 sm:gap-3.5 sm:p-4">
        {/* Thumbnail */}
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-1 sm:h-16 sm:w-16">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film
                className="h-5 w-5 text-text-tertiary/40"
                aria-hidden="true"
              />
            </div>
          )}
        </div>

        {/* Title + platforms */}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white">
            {href ? (
              <Link
                href={href}
                // Stretches over the whole card, so the entire surface is
                // clickable while staying one real, keyboard-reachable link.
                className="rounded outline-none after:absolute after:inset-0 after:content-['']"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          <PlatformIcons platforms={platforms} className="mt-1.5" />
        </div>
      </div>

      {/* Figures */}
      <dl className="mt-auto flex items-end justify-between gap-3 border-t border-line px-3.5 pt-3 sm:px-4">
        <div className="min-w-0">
          <dt className="text-[11px] text-text-tertiary">Max per post</dt>
          <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-white">
            {maxEarningPerPostPerCreator > 0 ? (
              inr(maxEarningPerPostPerCreator)
            ) : (
              <span className="font-medium text-text-secondary">—</span>
            )}
          </dd>
        </div>

        <div className="shrink-0 text-right">
          <dt className="text-[11px] text-text-tertiary">Rate</dt>
          <dd className="mt-0.5 text-sm tabular-nums text-white">
            {/* A campaign with no published rate reads as "On request" — "₹0"
                looks like a bug rather than a rate that isn't set yet. */}
            {feePerCreator > 0 ? (
              <>
                <span className="font-semibold">{inr(feePerCreator)}</span>
                <span className="text-text-tertiary"> /1M</span>
              </>
            ) : (
              <span className="font-medium text-text-secondary">On request</span>
            )}
          </dd>
        </div>
      </dl>

      {/*
        Completion slider. A labelled bar rather than a hairline at the card's
        edge: the percentage is the thing creators judge a campaign on, so it
        gets a caption and a full-height track instead of being decoration.
      */}
      <div className="px-3.5 pb-4 pt-4 sm:px-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-wider text-text-tertiary">
            Completed
          </span>
          <span className={`text-xs font-semibold tabular-nums ${textTone}`}>
            {progress}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.14]">
          <div className={`rail ${railTone}`} style={{ width: `${progress}%` }} />
        </div>
      </div>

      {action && (
        /* relative z-10 lifts the action above the stretched title link. */
        <div className="relative z-10 flex justify-end border-t border-line px-3.5 py-3 sm:px-4">
          {action}
        </div>
      )}
    </article>
  );
}
