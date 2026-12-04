import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import {
  changeUsername,
  checkUsername,
  getUsernameStatus,
} from "@/service/user/username.service";

/**
 * GET  /api/user/username             → { username, changesLeft }
 * GET  /api/user/username?check=name  → { username, available, error }
 * PATCH /api/user/username { username } → rename (max 2 times per account)
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const check = request.nextUrl.searchParams.get("check");

    if (check !== null) {
      if (!rateLimit(`username-check:${userId}`, 40, 60_000).success) {
        return errorResponse("Too many checks. Slow down a little.", 429);
      }
      return successResponse(await checkUsername(userId, check.slice(0, 64)));
    }

    return successResponse(await getUsernameStatus(userId));
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Get username error:", error);
    return errorResponse("Internal server error", 500);
  }
}

const bodySchema = z.object({ username: z.string().max(64) });

export async function PATCH(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    if (!rateLimit(`username-change:${userId}`, 10, 60_000).success) {
      return errorResponse("Too many attempts. Try again in a minute.", 429);
    }

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("Please enter a username.", 422);

    return successResponse(await changeUsername(userId, parsed.data.username));
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Change username error:", error);
    return errorResponse("Internal server error", 500);
  }
}
