import { Skeleton } from "@/components/ui/Skeleton";

export default function CampaignDetailLoading() {
  return (
    <div className="min-h-dvh bg-surface-0">
      {/* Sticky header placeholder */}
      <div className="border-b border-line bg-surface-0/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8">
        <Skeleton className="h-[220px] w-full rounded-2xl sm:h-[320px] md:h-[420px]" />
        <Skeleton className="h-8 w-2/3" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    </div>
  );
}
