"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

interface Entry {
  rank: number;
  username: string;
  earnings: number;
  views: number;
  isYou: boolean;
}

interface Board {
  entries: Entry[];
  viewer: Entry | null;
}

interface LeaderboardProps {
  /** Omit for the lifetime board across all campaigns. */
  campaignId?: string;
  title: string;
  subtitle?: string;
  emptyText?: string;
}

/* Top three get a subtle metal tint; everyone else is a plain number. */
const MEDAL: Record<number, string> = {
  1: "bg-amber-400/15 text-amber-300 ring-amber-400/30",
  2: "bg-slate-300/15 text-slate-200 ring-slate-300/30",
  3: "bg-orange-400/15 text-orange-300 ring-orange-400/30",
};

const formatMoney = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const formatViews = (n: number) =>
  Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

function Row({ entry }: { entry: Entry }) {
  const medal = MEDAL[entry.rank];
  return (
    <li
      className={cn(
        "flex items-center gap-3 px-4 py-3 sm:px-5",
        entry.isYou && "bg-brand/10",
      )}
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
          medal ? `ring-1 ${medal}` : "text-text-tertiary",
        )}
        aria-label={`Rank ${entry.rank}`}
      >
        {entry.rank}
      </span>

      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm font-semibold uppercase text-text-secondary"
        aria-hidden="true"
      >
        {entry.username.charAt(0)}
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-medium text-text-primary">
          <span className="truncate">{entry.username}</span>
          {entry.isYou && (
            <span className="shrink-0 rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-semibold text-brand-soft">
              You
            </span>
          )}
        </p>
        <p className="text-xs text-text-tertiary">{formatViews(entry.views)} views</p>
      </div>

      <span className="shrink-0 text-sm font-semibold tabular-nums text-text-primary">
        {formatMoney(entry.earnings)}
      </span>
    </li>
  );
}

function RowSkeleton() {
  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <Skeleton className="h-7 w-7 rounded-full" />
      <Skeleton className="h-9 w-9 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-4 w-16" />
    </li>
  );
}

export default function Leaderboard({
  campaignId,
  title,
  subtitle,
  emptyText = "No earnings yet. Be the first on the board!",
}: LeaderboardProps) {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const url = campaignId
      ? `/api/user/leaderboard?campaignId=${encodeURIComponent(campaignId)}`
      : "/api/user/leaderboard";

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.success) setBoard(data.data);
        else setFailed(true);
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface-2">
      <header className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300">
          <Trophy className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
          {subtitle && <p className="text-xs text-text-tertiary">{subtitle}</p>}
        </div>
      </header>

      {failed ? (
        <p className="px-5 py-10 text-center text-sm text-text-tertiary">
          Couldn&apos;t load the leaderboard. Please try again later.
        </p>
      ) : !board ? (
        <ul className="divide-y divide-line" aria-busy="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <RowSkeleton key={i} />
          ))}
        </ul>
      ) : board.entries.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-text-tertiary">{emptyText}</p>
      ) : (
        <>
          <ol className="divide-y divide-line">
            {board.entries.map((e) => (
              <Row key={`${e.rank}-${e.username}`} entry={e} />
            ))}
          </ol>
          {board.viewer && (
            <div className="border-t border-dashed border-line-strong">
              <p className="px-4 pt-3 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary sm:px-5">
                Your position
              </p>
              <ul>
                <Row entry={board.viewer} />
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
