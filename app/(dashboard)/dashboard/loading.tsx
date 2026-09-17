import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Route-level loading UI.
 *
 * Mirrors the dashboard's chrome (sidebar rail + content column) so navigating
 * in shows the real layout immediately instead of a blank screen, and nothing
 * jumps when the page itself renders.
 */
export default function DashboardLoading() {
  return (
    <div className="flex h-dvh overflow-hidden bg-surface-0">
      {/* Sidebar rail (desktop) */}
      <div className="hidden w-[72px] shrink-0 flex-col items-center gap-4 border-r border-line bg-surface-1 py-6 md:flex">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="mt-4 flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-10 rounded-xl" />
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 md:p-8">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
