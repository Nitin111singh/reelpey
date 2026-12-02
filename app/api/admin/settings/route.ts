import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { SETTING_KEYS, getSettingsStatus, setSetting } from "@/lib/app-settings";

/** GET /api/admin/settings: masked status of each setting (never raw values). */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return successResponse({ settings: await getSettingsStatus() });
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Get settings error:", error);
    return errorResponse("Internal server error", 500);
  }
}

const updateSchema = z.object({
  key: z.enum(SETTING_KEYS),
  /** Empty string or null clears the saved value. */
  value: z.string().max(8000).nullable(),
});

/** PUT /api/admin/settings: save or clear one setting. */
export async function PUT(request: NextRequest) {
  try {
    await requireAdmin(request);
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) return errorResponse("Invalid setting", 422);
    const v = parsed.data.value?.trim();
    if (parsed.data.key === "FACEBOOK_COOKIE" && v && !(/\bc_user=\d+/.test(v) && /\bxs=[^;\s]+/.test(v))) {
      return errorResponse("Paste both cookies in this format: c_user=<number>; xs=<value>", 422);
    }
    await setSetting(parsed.data.key, parsed.data.value);
    return successResponse({ settings: await getSettingsStatus() });
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Update settings error:", error);
    return errorResponse("Internal server error", 500);
  }
}
