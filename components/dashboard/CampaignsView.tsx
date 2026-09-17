"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Compass, Loader2, Send } from "lucide-react";
import type { CampaignItem } from "@/components/dashboard/types";
import CampaignCard from "@/components/campaigns/CampaignCard";
import { CampaignCardSkeleton } from "@/components/ui/Skeleton";

export default function CampaignsView() {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const observerRef = useRef<HTMLDivElement | null>(null);

  const fetchCampaigns = useCallback(async (cursor?: string) => {
    const isFirstLoad = !cursor;
    if (isFirstLoad) setIsLoading(true);
    else setIsFetchingMore(true);

    try {
      const url = cursor
        ? `/api/user/campaigns?cursor=${cursor}&limit=12`
        : `/api/user/campaigns?limit=12`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.success) {
        setCampaigns((prev) =>
          isFirstLoad ? data.data.campaigns : [...prev, ...data.data.campaigns]
        );
        setNextCursor(data.data.nextCursor);
        setHasMore(data.data.hasMore);
      }
    } catch (err) {
      console.error("Failed to fetch campaigns:", err);
    } finally {
      setIsLoading(false);
      setIsFetchingMore(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (!hasMore || isFetchingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextCursor && hasMore && !isFetchingMore) {
          fetchCampaigns(nextCursor);
        }
      },
      { threshold: 0.1 }
    );

    const el = observerRef.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, [hasMore, nextCursor, isFetchingMore, fetchCampaigns]);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">
      <header className="py-2">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Campaigns
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Browse open campaigns and submit your content.
        </p>
      </header>

      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          aria-busy="true"
          aria-live="polite"
        >
          <span className="sr-only">Loading campaigns…</span>
          {Array.from({ length: 6 }).map((_, i) => (
            <CampaignCardSkeleton key={i} />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line py-16 text-center">
          <Compass
            className="mb-4 h-12 w-12 text-text-tertiary/40"
            aria-hidden="true"
          />
          <p className="mb-1 font-medium text-white">No campaigns available</p>
          <p className="max-w-xs text-sm text-text-tertiary">
            Check back later for new opportunities.
          </p>
        </div>
      ) : (
        <>
          {/* Campaigns Grid — same card the marketing page uses. */}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {campaigns.map((c) => (
              <li key={c.id}>
                <CampaignCard
                  href={`/dashboard/campaigns/${c.id}`}
                  campaign={{
                    id: c.id,
                    name: c.name,
                    image: c.images[0] ?? null,
                    platforms: c.supportedPlatforms,
                    feePerCreator: c.feePerCreator,
                    maxEarningPerPostPerCreator: c.maxEarningPerPostPerCreator,
                    completionPercentage: c.completionPercentage,
                  }}
                  action={
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/dashboard/campaigns/${c.id}`}
                        className="flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-text-secondary transition-colors hover:bg-white/5 hover:text-white"
                      >
                        Details
                      </Link>
                      <Link
                        href={`/dashboard/campaigns/${c.id}?submit=1`}
                        className="flex min-h-9 touch-manipulation select-none items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-strong active:scale-95"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Submit
                      </Link>
                    </div>
                  }
                />
              </li>
            ))}
          </ul>

          {/* Infinite scroll sentinel */}
          <div
            ref={observerRef}
            className="flex items-center justify-center py-8"
          >
            {isFetchingMore && (
              <Loader2 className="w-6 h-6 text-brand-soft animate-spin" />
            )}
            {!hasMore && campaigns.length > 0 && (
              <p className="text-sm text-text-tertiary">
                You&apos;ve seen all campaigns
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
