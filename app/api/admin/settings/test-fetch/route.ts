import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { fetchVideoViews, ViewFetchError } from "@/service/views/view-fetcher.service";

const schema = z.object({ url: z.string().trim().min(1).max(2000) });

/**
 * POST /api/admin/settings/test-fetch
 * Try fetching views for any video URL, to check the saved credentials work.
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return errorResponse("Please enter a video URL", 422);
    const result = await fetchVideoViews(parsed.data.url);
    return successResponse(result);
  } catch (error) {
    if (error instanceof ViewFetchError) return errorResponse(error.message, 502);
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Test fetch error:", error);
    return errorResponse("Internal server error", 500);
  }
}
