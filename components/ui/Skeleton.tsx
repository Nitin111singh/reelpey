import { cn } from "@/lib/utils";

/**
 * Placeholder block shown while real content loads.
 *
 * Skeletons are sized to match the content they stand in for so swapping in the
 * real thing doesn't shift the layout — that's the whole point of using them
 * over a spinner.
 */
export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton", className)}
      {...props}
    />
  );
}

/**
 * Placeholder matching the compact campaign card — same thumbnail size, same
 * two-row footer — so nothing shifts when the real data lands.
 */
export function CampaignCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface-2">
      <div className="flex gap-3.5 p-4">
        <Skeleton className="h-16 w-16 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2 pt-1">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <div className="flex items-end justify-between border-t border-line px-4 pb-4 pt-3">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-20" />
      </div>
      <Skeleton className="h-1 w-full rounded-none" />
    </div>
  );
}

/** Placeholder matching one row of the submissions list. */
export function SubmissionRowSkeleton() {
  return (
    <div className="card flex items-center gap-3 p-4">
      <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
    </div>
  );
}

/** Full-page placeholder used by route-level `loading.tsx` files. */
export function PageSkeleton() {
  return (
    <div className="container-page space-y-6 py-8">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}

export default Skeleton;
