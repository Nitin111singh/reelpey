"use client";

import Leaderboard from "@/components/leaderboard/Leaderboard";

export default function LeaderboardView() {
  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-3xl mx-auto space-y-4 sm:space-y-6">
      <header className="py-2">
        <h1 className="text-2xl font-bold tracking-tight text-white">Leaderboard</h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Top creators by total earnings. Open any campaign to see its own top 10.
        </p>
      </header>

      <Leaderboard
        title="Lifetime top 10"
        subtitle="Earnings across all campaigns · refreshes every minute"
      />
    </div>
  );
}
