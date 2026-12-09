import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { calculateEarnings } from "@/lib/social-links";
import { submissionWhere, UserTotalsDelta } from "@/lib/admin-submissions";
import { fetchVideoViews } from "@/service/views/view-fetcher.service";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Max rows per fetch-views call: the client sends a page in small chunks so
 *  each request stays well under serverless timeouts and shows progress. */
const FETCH_BATCH_MAX = 10;
/** Parallel platform lookups per request (keeps IG/FB rate limits happy). */
const FETCH_CONCURRENCY = 3;

const idList = (max: number) => z.array(z.string().uuid()).min(1).max(max);

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set-status"),
    status: z.enum(["APPROVED", "REJECTED"]),
    ids: idList(100),
  }),
  z.object({
    action: z.literal("approve-all-pending"),
    username: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal("fetch-views"),
    ids: idList(FETCH_BATCH_MAX),
  }),
]);

/**
 * POST /api/admin/campaigns/[id]/submissions/bulk
 *
 *  - set-status          { status, ids }   approve/reject many rows in ONE transaction
 *  - approve-all-pending { username? }     PENDING → APPROVED for the whole campaign
 *                                          (matching the search filter) in one UPDATE
 *  - fetch-views         { ids }           fetch views from the platforms and SAVE
 *                                          the changed rows in one transaction
 *
 * User totals (totalViews / moneyEarned) are delta-updated with the same rule as
 * the single-row endpoints: rejected submissions don't count.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id: campaignId } = await params;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("Invalid bulk request", 422);
    const body = parsed.data;

    // ── Approve / reject selected ────────────────────────────────────────────
    if (body.action === "set-status") {
      const newStatus = body.status;
      const changed = await prisma.$transaction(async (tx) => {
        const rows = await tx.campaignSubmission.findMany({
          where: { id: { in: body.ids }, campaignId, status: { not: newStatus } },
          select: { id: true, userId: true, status: true, views: true, earnings: true },
        });
        if (rows.length === 0) return [];

        await tx.campaignSubmission.updateMany({
          where: { id: { in: rows.map((r) => r.id) } },
          data: { status: newStatus },
        });

        const delta = new UserTotalsDelta();
        for (const r of rows) {
          const wasRejected = r.status === "REJECTED";
          const nowRejected = newStatus === "REJECTED";
          if (wasRejected === nowRejected) continue; // PENDING ↔ APPROVED: no change
          const sign = nowRejected ? -1 : 1;
          delta.add(r.userId, sign * (r.views ?? 0), sign * (r.earnings ?? 0));
        }
        await delta.apply(tx);
        return rows.map((r) => r.id);
      });
      return successResponse({ updated: changed.length, ids: changed });
    }

    // ── Approve every pending submission ────────────────────────────────────
    if (body.action === "approve-all-pending") {
      // PENDING → APPROVED never changes user totals, so a single UPDATE is enough.
      const result = await prisma.campaignSubmission.updateMany({
        where: submissionWhere(campaignId, { username: body.username || undefined, status: "PENDING" }),
        data: { status: "APPROVED" },
      });
      return successResponse({ updated: result.count });
    }

    // ── Fetch + save views for selected ─────────────────────────────────────
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { feePerCreator: true, maxEarningPerPostPerCreator: true },
    });
    if (!campaign) return errorResponse("Campaign not found", 404);

    const rows = await prisma.campaignSubmission.findMany({
      where: { id: { in: body.ids }, campaignId },
      select: { id: true, userId: true, status: true, videoLink: true, views: true, earnings: true },
    });

    type Result =
      | { id: string; ok: true; views: number; earnings: number; changed: boolean }
      | { id: string; ok: false; skipped?: boolean; error: string };

    const results: Result[] = [];
    // Rejected rows aren't paid, so don't spend platform requests on them.
    const toFetch = rows.filter((r) => {
      if (r.status === "REJECTED") {
        results.push({ id: r.id, ok: false, skipped: true, error: "Skipped (rejected)" });
        return false;
      }
      return true;
    });

    const fetched: { row: (typeof rows)[number]; views: number; earnings: number }[] = [];
    for (let i = 0; i < toFetch.length; i += FETCH_CONCURRENCY) {
      const chunk = toFetch.slice(i, i + FETCH_CONCURRENCY);
      const settled = await Promise.allSettled(chunk.map((r) => fetchVideoViews(r.videoLink)));
      settled.forEach((s, j) => {
        const row = chunk[j];
        if (s.status === "fulfilled") {
          const views = s.value.views;
          const earnings = calculateEarnings(views, campaign.feePerCreator, campaign.maxEarningPerPostPerCreator);
          fetched.push({ row, views, earnings });
        } else {
          const msg = s.reason instanceof Error ? s.reason.message : "Couldn't fetch views";
          results.push({ id: row.id, ok: false, error: msg });
        }
      });
    }

    // Only write rows whose numbers actually changed. The platform lookups can
    // take a while, so re-read each row inside the transaction: if an admin
    // edited or rejected it meanwhile, the user-total deltas must use the
    // CURRENT values (and rejected rows don't count toward totals).
    const candidates = fetched.filter((f) => f.views !== f.row.views || f.earnings !== f.row.earnings);
    const changedIds = new Set<string>();
    if (candidates.length > 0) {
      await prisma.$transaction(async (tx) => {
        const current = await tx.campaignSubmission.findMany({
          where: { id: { in: candidates.map((f) => f.row.id) }, campaignId },
          select: { id: true, userId: true, status: true, views: true, earnings: true },
        });
        const byId = new Map(current.map((c) => [c.id, c]));
        const delta = new UserTotalsDelta();
        for (const f of candidates) {
          const cur = byId.get(f.row.id);
          if (!cur) continue; // deleted meanwhile
          if (f.views === cur.views && f.earnings === cur.earnings) continue;
          await tx.campaignSubmission.update({
            where: { id: cur.id },
            data: { views: f.views, earnings: f.earnings },
          });
          if (cur.status !== "REJECTED") {
            delta.add(cur.userId, f.views - (cur.views ?? 0), f.earnings - (cur.earnings ?? 0));
          }
          changedIds.add(cur.id);
        }
        await delta.apply(tx);
      });
    }
    for (const f of fetched) {
      results.push({ id: f.row.id, ok: true, views: f.views, earnings: f.earnings, changed: changedIds.has(f.row.id) });
    }

    return successResponse({ results, saved: changedIds.size });
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Bulk submissions error:", error);
    return errorResponse("Internal server error", 500);
  }
}
