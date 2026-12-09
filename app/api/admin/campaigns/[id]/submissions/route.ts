import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { getImageUrls } from "@/lib/storage";
import { AppError } from "@/lib/errors";
import { submissionWhere, parseStatusFilter } from "@/lib/admin-submissions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const { searchParams } = request.nextUrl;
    const page     = Math.max(1, Number(searchParams.get("page")  ?? "1"));
    const limit    = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "20")));
    const username = searchParams.get("username")?.trim() || undefined;
    const skip     = (page - 1) * limit;

    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) return errorResponse("Campaign not found", 404);

    const status   = parseStatusFilter(searchParams.get("status"));
    // Stat cards ignore the status filter (they show every status) but follow the search.
    const statsWhere = submissionWhere(id, { username });
    const where      = submissionWhere(id, { username, status });

    const [submissions, total, byStatus] = await prisma.$transaction([
      prisma.campaignSubmission.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, username: true, email: true, phoneNumber: true } },
        },
      }),
      prisma.campaignSubmission.count({ where }),
      // Campaign-wide totals (respecting the search filter), not just this page.
      prisma.campaignSubmission.groupBy({
        by: ["status"],
        where: statsWhere,
        orderBy: { status: "asc" },
        _count: { _all: true },
        _sum: { views: true, earnings: true },
      }),
    ]);

    // Rejected submissions don't count toward views/earnings.
    const stats = { total: 0, approved: 0, rejected: 0, pending: 0, totalViews: 0, totalEarnings: 0 };
    for (const g of byStatus) {
      const count = (g._count as { _all?: number } | undefined)?._all ?? 0;
      stats.total += count;
      if (g.status === "APPROVED") stats.approved = count;
      else if (g.status === "REJECTED") stats.rejected = count;
      else if (g.status === "PENDING") stats.pending = count;
      if (g.status !== "REJECTED") {
        stats.totalViews += g._sum?.views ?? 0;
        stats.totalEarnings += g._sum?.earnings ?? 0;
      }
    }
    stats.totalEarnings = Math.round(stats.totalEarnings * 100) / 100;

    return successResponse({
      submissions,
      total,
      stats,
      page,
      limit,
      campaign: { ...campaign, images: getImageUrls(campaign.images) },
    });
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("List submissions error:", error);
    return errorResponse("Internal server error", 500);
  }
}
