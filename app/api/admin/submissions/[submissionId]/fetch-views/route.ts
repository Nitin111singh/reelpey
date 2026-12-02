import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { calculateEarnings } from "@/lib/social-links";
import { fetchVideoViews, ViewFetchError } from "@/service/views/view-fetcher.service";

/**
 * POST /api/admin/submissions/[submissionId]/fetch-views
 * Look up the current public view count for a submission's video link.
 *
 * Does NOT save anything: returns { views, earnings } so the admin can review
 * (and edit) the numbers before saving via PATCH /api/admin/submissions/[id].
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    await requireAdmin(request);
    const { submissionId } = await params;

    const submission = await prisma.campaignSubmission.findUnique({
      where: { id: submissionId },
      select: {
        videoLink: true,
        campaign: { select: { feePerCreator: true, maxEarningPerPostPerCreator: true } },
      },
    });
    if (!submission) return errorResponse("Submission not found", 404);

    const result = await fetchVideoViews(submission.videoLink);
    const earnings = calculateEarnings(
      result.views,
      submission.campaign.feePerCreator,
      submission.campaign.maxEarningPerPostPerCreator,
    );

    return successResponse({ ...result, earnings });
  } catch (error) {
    if (error instanceof ViewFetchError) return errorResponse(error.message, 502);
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Fetch views error:", error);
    return errorResponse("Couldn't fetch views. Please enter them manually.", 500);
  }
}
