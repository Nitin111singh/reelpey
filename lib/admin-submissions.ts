import "server-only";
import type { Prisma, SubmissionStatus } from "@prisma/client";

export const SUBMISSION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

export function parseStatusFilter(v: string | null | undefined): SubmissionStatus | undefined {
  return SUBMISSION_STATUSES.includes(v as SubmissionStatus) ? (v as SubmissionStatus) : undefined;
}

/**
 * The admin submissions filter for one campaign, shared by the list, stats,
 * export and bulk endpoints so they always match the same rows.
 * `username` matches the public username or the email (admins often search by email).
 */
export function submissionWhere(
  campaignId: string,
  opts: { username?: string; status?: SubmissionStatus } = {},
): Prisma.CampaignSubmissionWhereInput {
  return {
    campaignId,
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.username
      ? {
          user: {
            OR: [
              { username: { contains: opts.username, mode: "insensitive" as const } },
              { email: { contains: opts.username, mode: "insensitive" as const } },
            ],
          },
        }
      : {}),
  };
}

/** Accumulates per-user deltas for User.totalViews / User.moneyEarned. */
export class UserTotalsDelta {
  private map = new Map<string, { views: number; earnings: number }>();

  add(userId: string, views: number, earnings: number) {
    if (!views && !earnings) return;
    const cur = this.map.get(userId) ?? { views: 0, earnings: 0 };
    cur.views += views;
    cur.earnings += earnings;
    this.map.set(userId, cur);
  }

  /** One UPDATE per affected user (only users whose totals actually changed). */
  async apply(tx: Prisma.TransactionClient) {
    for (const [userId, d] of this.map) {
      const earnings = Math.round(d.earnings * 100) / 100;
      if (!d.views && !earnings) continue;
      await tx.user.update({
        where: { id: userId },
        data: { totalViews: { increment: d.views }, moneyEarned: { increment: earnings } },
      });
    }
  }
}
