import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { getLeaderboard } from "@/service/leaderboard/leaderboard.service";

const campaignIdSchema = z.uuid();

/**
 * GET /api/user/leaderboard?campaignId=<uuid>
 * Top 10 creators by earnings. Without campaignId it returns the lifetime
 * board across all campaigns. Also returns the viewer's own rank when they
 * aren't in the top 10.
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);

    const raw = request.nextUrl.searchParams.get("campaignId");
    let campaignId: string | undefined;
    if (raw) {
      const parsed = campaignIdSchema.safeParse(raw);
      if (!parsed.success) return errorResponse("Invalid campaign id", 400);
      campaignId = parsed.data;
    }

    const board = await getLeaderboard(userId, campaignId);
    const res = successResponse(board);
    // Let the browser reuse the response briefly (e.g. when switching tabs back
    // and forth). It is per-user (contains "you"), so never shared caches.
    res.headers.set("Cache-Control", "private, max-age=60");
    return res;
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Get leaderboard error:", error);
    return errorResponse("Internal server error", 500);
  }
}
