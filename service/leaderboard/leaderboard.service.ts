import "server-only";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { isUnsafePublicName } from "@/lib/username";

/**
 * Earnings leaderboards: lifetime (all campaigns) and per-campaign.
 *
 * Earnings follow the same rule as the user stats routes: every submission
 * counts except REJECTED ones. Totals are summed from submissions rather than
 * read from User.moneyEarned, so the board always agrees with what creators
 * see on their own Submissions page.
 *
 * Cost: the top 10 is one GROUP BY query (on indexed columns) plus one username
 * lookup, cached in memory for CACHE_TTL_MS and shared by every viewer. The
 * viewer's own rank costs two small extra queries, and only when they are
 * outside the top 10.
 */

const TOP_N = 10;
const CACHE_TTL_MS = 60_000;
const CACHE_MAX_ENTRIES = 500;

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  earnings: number;
  views: number;
}

/** What the API returns: internal user ids are replaced by an `isYou` flag. */
export interface PublicLeaderboardEntry extends Omit<LeaderboardEntry, "userId"> {
  isYou: boolean;
}

export interface Leaderboard {
  entries: PublicLeaderboardEntry[];
  /** The viewer's own standing when outside the top 10; null if they have no earnings or are already listed. */
  viewer: PublicLeaderboardEntry | null;
}

function toPublic({ userId, ...rest }: LeaderboardEntry, viewerId: string): PublicLeaderboardEntry {
  return { ...rest, isYou: userId === viewerId };
}

interface CachedTop {
  at: number;
  entries: LeaderboardEntry[];
}

const cache = new Map<string, CachedTop>();

const ANONYMOUS = "Anonymous creator";

/** Safety net: a missing handle or a leftover email is never shown. */
const publicName = (username: string | null) =>
  isUnsafePublicName(username) ? ANONYMOUS : username!;

const round2 = (n: number) => Math.round(n * 100) / 100;

function baseWhere(campaignId?: string): Prisma.CampaignSubmissionWhereInput {
  return {
    status: { not: "REJECTED" },
    ...(campaignId && { campaignId }),
  };
}

async function loadTop(campaignId?: string): Promise<LeaderboardEntry[]> {
  const key = campaignId ?? "lifetime";
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.entries;

  const groups = await prisma.campaignSubmission.groupBy({
    by: ["userId"],
    where: baseWhere(campaignId),
    _sum: { earnings: true, views: true },
    having: { earnings: { _sum: { gt: 0 } } },
    // Views break ties so the order is stable between refreshes.
    orderBy: [{ _sum: { earnings: "desc" } }, { _sum: { views: "desc" } }],
    take: TOP_N,
  });

  const users = groups.length
    ? await prisma.user.findMany({
        where: { id: { in: groups.map((g) => g.userId) } },
        select: { id: true, username: true },
      })
    : [];
  const nameById = new Map(users.map((u) => [u.id, publicName(u.username)]));

  // Competition ranking: equal earnings share a rank (1, 2, 2, 4).
  const entries: LeaderboardEntry[] = [];
  groups.forEach((g, i) => {
    const earnings = round2(g._sum.earnings ?? 0);
    const prev = entries[i - 1];
    entries.push({
      rank: prev && prev.earnings === earnings ? prev.rank : i + 1,
      userId: g.userId,
      username: nameById.get(g.userId) ?? ANONYMOUS,
      earnings,
      views: g._sum.views ?? 0,
    });
  });

  if (cache.size >= CACHE_MAX_ENTRIES) cache.clear();
  cache.set(key, { at: Date.now(), entries });
  return entries;
}

async function loadViewer(
  viewerId: string,
  viewerName: string,
  campaignId?: string,
): Promise<LeaderboardEntry | null> {
  const mine = await prisma.campaignSubmission.aggregate({
    where: { ...baseWhere(campaignId), userId: viewerId },
    _sum: { earnings: true, views: true },
  });
  const earnings = round2(mine._sum.earnings ?? 0);
  if (earnings <= 0) return null;

  const campaignFilter = campaignId
    ? Prisma.sql`AND "campaignId" = ${campaignId}`
    : Prisma.empty;
  const [{ ahead }] = await prisma.$queryRaw<{ ahead: bigint }[]>`
    SELECT COUNT(*) AS ahead FROM (
      SELECT "userId" FROM "campaign_submissions"
      WHERE "status" <> 'REJECTED' ${campaignFilter}
      GROUP BY "userId"
      HAVING ROUND(SUM("earnings")::numeric, 2) > ${earnings}
    ) t`;

  return {
    rank: Number(ahead) + 1,
    userId: viewerId,
    username: viewerName,
    earnings,
    views: mine._sum.views ?? 0,
  };
}

export async function getLeaderboard(
  viewerId: string,
  campaignId?: string,
): Promise<Leaderboard> {
  const entries = await loadTop(campaignId);

  let viewer: LeaderboardEntry | null = null;
  if (!entries.some((e) => e.userId === viewerId)) {
    const me = await prisma.user.findUnique({
      where: { id: viewerId },
      select: { username: true },
    });
    if (me) viewer = await loadViewer(viewerId, publicName(me.username), campaignId);
  }

  return {
    entries: entries.map((e) => toPublic(e, viewerId)),
    viewer: viewer && toPublic(viewer, viewerId),
  };
}
