import { z } from "zod";

/**
 * Zod schemas and types for Instagram account verification.
 */

// ── Instagram URL/Username Input ───────────────────────────


export const initiateVerificationSchema = z.object({
  input: z
    .string()
    .min(1, "Username or profile URL is required")
    .transform((val) => val.trim()),
  platform: z.enum(["INSTAGRAM", "YOUTUBE", "FACEBOOK"]).default("INSTAGRAM"),
});

export const verifyAccountSchema = z.object({
  accountId: z.string().uuid("Invalid account ID"),
});

export const deleteAccountSchema = z.object({
  accountId: z.string().uuid("Invalid account ID"),
});

// ── Response Types ─────────────────────────────────────────

export type ManualVerificationStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";
export type SocialPlatform = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK";

export interface ConnectedAccountResponse {
  id: string;
  platform: SocialPlatform;
  username: string;
  accountUrl: string;
  isVerified: boolean;
  verifiedAt: string | null;
  createdAt: string;
  manualVerificationStatus: ManualVerificationStatus;
}

export interface InitiateVerificationResponse {
  accountId: string;
  platform: SocialPlatform;
  verificationCode: string;
  username: string;
  accountUrl: string;
  /** Whether the server can check the code automatically (Instagram only for now). */
  autoVerify: boolean;
  instructions: string;
}

export interface VerifyAccountResponse {
  success: boolean;
  message: string;
  account?: ConnectedAccountResponse;
  requiresManualConfirmation?: boolean;
  pendingAdminReview?: boolean;
}

export interface AdminVerificationRequest {
  id: string;
  platform: SocialPlatform;
  username: string;
  accountUrl: string;
  verificationCode: string;
  manualVerificationStatus: ManualVerificationStatus;
  adminNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string | null;
    email: string;
  };
}

// ── Inferred Types ─────────────────────────────────────────

export type InitiateVerificationInput = z.infer<typeof initiateVerificationSchema>;
export type VerifyAccountInput = z.infer<typeof verifyAccountSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
