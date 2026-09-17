interface CampaignProgressProps {
  /** Completion percentage, 0–100. */
  value: number;
  /** Optional smaller, compact variant for cards. */
  compact?: boolean;
  className?: string;
}

/**
 * Progress bar showing how much of a campaign is completed.
 *
 * Shares the colour logic of the campaign card: green while budget remains,
 * amber once it's nearly exhausted, muted when finished.
 */
export default function CampaignProgress({
  value,
  compact = false,
  className = "",
}: CampaignProgressProps) {
  const pct = Math.min(100, Math.max(0, Math.round(value || 0)));

  const tone =
    pct >= 100 ? "rail-done" : pct >= 80 ? "rail-amber" : "rail-green";
  const textTone =
    pct >= 100
      ? "text-text-tertiary"
      : pct >= 80
        ? "text-amber-400"
        : "text-emerald-400";

  return (
    <div className={className}>
      <div
        className={`flex items-center justify-between mb-1.5 ${
          compact ? "text-[10px]" : "text-xs"
        } text-text-tertiary`}
      >
        <span className="uppercase tracking-wider">Campaign Completed</span>
        <span className={`font-semibold tabular-nums ${textTone}`}>{pct}%</span>
      </div>
      <div className="progress-bar" style={{ height: compact ? 4 : 8 }}>
        <div className={`rail ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
