import "server-only";

import prisma from "@/lib/prisma";
import { getImageUrls } from "@/lib/storage";

/**
 * Active campaigns shown on the marketing homepage.
 *
 * Ordered by budget, so the biggest campaigns lead — and because the list comes
 * from the database, the homepage never advertises a campaign that has ended.
 */
export interface FeaturedCampaign {
  id: string;
  name: string;
  image: string | null;
  platforms: string[];
  feePerCreator: number;
  maxEarningPerPostPerCreator: number;
  maxSubmissionsPerAccount: number;
  completionPercentage: number;
}

export async function getFeaturedCampaigns(
  limit = 8
): Promise<FeaturedCampaign[]> {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { status: "ACTIVE" },
      /*
       * Campaigns that actually quote a per-view fee come first — a card
       * reading "₹0 /1M" undersells the platform — then by budget, so the
       * biggest live campaigns lead.
       */
      orderBy: [
        { feePerCreator: "desc" },
        { totalBudget: "desc" },
        { createdAt: "desc" },
      ],
      take: Math.min(limit, 12),
      select: {
        id: true,
        name: true,
        images: true,
        supportedPlatforms: true,
        feePerCreator: true,
        maxEarningPerPostPerCreator: true,
        maxSubmissionsPerAccount: true,
        completionPercentage: true,
      },
    });

    return campaigns.map((campaign) => {
      /*
       * Resolving image URLs needs R2 configuration, which isn't present in
       * every environment. The artwork is optional — the figures are the point
       * — so a missing storage config falls back to the placeholder rather than
       * dropping the campaign entirely.
       */
      let image: string | null = null;
      try {
        [image] = getImageUrls(campaign.images ?? []);
      } catch {
        image = null;
      }

      return {
        id: campaign.id,
        name: campaign.name,
        image: image ?? null,
        platforms: campaign.supportedPlatforms,
        feePerCreator: campaign.feePerCreator,
        maxEarningPerPostPerCreator: campaign.maxEarningPerPostPerCreator,
        maxSubmissionsPerAccount: campaign.maxSubmissionsPerAccount,
        completionPercentage: campaign.completionPercentage,
      };
    });
  } catch (error) {
    // The homepage must render even if the database is unreachable — the
    // preview is illustrative, not essential. Fall back to hiding it.
    console.error("[featured-campaign] lookup failed:", error);
    return [];
  }
}
