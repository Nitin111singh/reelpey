import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { signupSchema } from "@/types/auth";
import authService from "@/service/auth/auth.service";
import { successResponse, errorResponse } from "@/lib/api-response";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

/**
 * POST /api/auth/signup
 * Complete signup — called after phone OTP has been verified on the frontend.
 * Creates user and sends the verification email. Does not log the user in.
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limit by IP
    const ip = getClientIp(request);
    const rateLimitResult = rateLimit(`signup:${ip}`, 5, 60_000);
    if (!rateLimitResult.success) {
      return errorResponse("Too many requests. Please try again later.", 429);
    }

    const body = await request.json();

    // Validate input
    const validated = signupSchema.parse(body);

    // Register user. No session is issued here: the user must verify their
    // email and then log in (login rejects unverified accounts).
    const result = await authService.register(validated);
    return successResponse({ user: result.user }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return errorResponse(validationError.message, 422);
    }

    if (error instanceof AppError) {
      return errorResponse(error.message, error.statusCode);
    }

    console.error("Signup error:", error);
    return errorResponse("Internal server error", 500);
  }
}
