"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Film,
  Loader2,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import CampaignHero from "@/components/dashboard/campaigns/CampaignHero";
import CampaignMeta from "@/components/dashboard/campaigns/CampaignMeta";
import CampaignStatsGrid from "@/components/dashboard/campaigns/CampaignStatsGrid";
import CampaignProgress from "@/components/dashboard/campaigns/CampaignProgress";
import LinkifiedText from "@/components/LinkifiedText";
import SubmitVideoModal from "@/components/dashboard/campaigns/SubmitVideoModal";
import SubmitCTA from "@/components/dashboard/campaigns/SubmitCTA";
import Leaderboard from "@/components/leaderboard/Leaderboard";

interface CampaignDetail {
  id: string;
  images: string[];
  name: string;
  description: string;
  totalBudget: number;
  supportedPlatforms: string[];
  maxSubmissionsPerAccount: number;
  feePerCreator: number;
  maxEarningPerPostPerCreator: number;
  completionPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  // Submission modal state
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [videoLink, setVideoLink] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  useEffect(() => {
    async function fetchCampaign() {
      try {
        const res = await fetch(`/api/user/campaigns/${id}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
          setError(data.error?.message ?? "Campaign not found");
          return;
        }

        setCampaign(data.data);
      } catch {
        setError("Failed to load campaign");
      } finally {
        setIsLoading(false);
      }
    }

    fetchCampaign();
  }, [id]);

  // Auto-open the submit modal when arriving from a card's "Submit" button (?submit=1)
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("submit") === "1"
    ) {
      setIsSubmitOpen(true);
    }
  }, []);

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!videoLink.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/user/campaigns/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoLink: videoLink.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        showToast(data.error?.message ?? "Submission failed.", false);
      } else {
        showToast("Submission sent successfully!", true);
        setVideoLink("");
        setIsSubmitOpen(false);
      }
    } catch {
      showToast("Network error. Please try again.", false);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-surface-0">
        <Loader2 className="w-8 h-8 text-brand-soft animate-spin" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-surface-0 px-4 text-white">
        <Film className="w-12 h-12 text-white/10" />
        <p className="text-text-secondary text-center">{error ?? "Campaign not found"}</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 text-sm font-medium bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface-0 text-white">
      {/* ── Toast ── */}
      {toast && (
        <div
          className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-60 flex items-center gap-3 px-4 sm:px-5 py-3 rounded-xl border shadow-2xl text-sm font-medium animate-fade-in-up max-w-[calc(100vw-2rem)] ${
            toast.ok
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          {toast.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{toast.msg}</span>
        </div>
      )}

      {/* ── Sticky Header ── */}
      <div className="sticky top-0 z-10 bg-surface-0/80 backdrop-blur-xl border-b border-line">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
          <button
            onClick={() => router.push("/dashboard?tab=campaigns")}
            className="flex items-center gap-1.5 sm:gap-2 text-text-secondary hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Campaigns</span>
            <span className="sm:hidden">Back</span>
          </button>

          <button
            onClick={() => setIsSubmitOpen(true)}
            className="flex items-center gap-2 bg-brand hover:bg-brand-strong active:bg-brand-strong text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-sm font-semibold transition-all duration-100 hover:scale-[1.02] active:scale-95 touch-manipulation select-none"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Submit Video</span>
            <span className="sm:hidden">Submit</span>
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-8 space-y-6 sm:space-y-8">
        <CampaignHero
          images={campaign.images}
          name={campaign.name}
          activeImage={activeImage}
          onImageChange={setActiveImage}
        />

        <CampaignMeta
          name={campaign.name}
          supportedPlatforms={campaign.supportedPlatforms}
          createdAt={campaign.createdAt}
        />

        <CampaignStatsGrid
          totalBudget={campaign.totalBudget}
          feePerCreator={campaign.feePerCreator}
          maxEarningPerPostPerCreator={campaign.maxEarningPerPostPerCreator}
          maxSubmissionsPerAccount={campaign.maxSubmissionsPerAccount}
        />

        {/* Completion progress */}
        <div className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-6">
          <CampaignProgress value={campaign.completionPercentage} />
        </div>

        {/* Description */}
        <div className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-6 space-y-3">
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">
            About this Campaign
          </h2>
          <LinkifiedText
            text={campaign.description}
            className="text-text-primary leading-relaxed whitespace-pre-wrap text-sm sm:text-base"
          />
        </div>

        <Leaderboard
          campaignId={campaign.id}
          title="Top earners"
          subtitle="Top 10 creators in this campaign · refreshes every minute"
          emptyText="No earnings in this campaign yet. Submit a video to claim the top spot!"
        />

        <SubmitCTA
          maxEarningPerPostPerCreator={campaign.maxEarningPerPostPerCreator}
          onSubmit={() => setIsSubmitOpen(true)}
        />
      </div>

      {/* ── Submit Video Modal ── */}
      <SubmitVideoModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        campaignName={campaign.name}
        maxSubmissionsPerAccount={campaign.maxSubmissionsPerAccount}
        supportedPlatforms={campaign.supportedPlatforms}
        videoLink={videoLink}
        onVideoLinkChange={setVideoLink}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
