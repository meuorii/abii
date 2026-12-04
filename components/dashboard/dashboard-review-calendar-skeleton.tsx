import { StudyCalendarPlotSkeleton } from "@/components/dashboard/study-calendar-skeleton";
import { SkeletonBlock, SkeletonCard } from "@/components/ui/skeleton";

function Bar({ className = "" }: { className?: string }) { return <SkeletonBlock className={`rounded-lg ${className}`} />; }

export function DashboardReviewCalendarSkeleton({ hasSecondaryAction = true }: { hasSecondaryAction?: boolean } = {}) {
  return <div aria-hidden="true" className="grid items-stretch gap-4 xl:grid-cols-12">
    <section data-skeleton-section="due-review" className="min-w-0 xl:col-span-8"><SkeletonCard className="flex h-full min-h-[360px] flex-col p-4 sm:p-6">
      <Bar className="h-5 w-36" />
      <div className="mt-4 flex min-h-[190px] flex-1 flex-col justify-center gap-4 rounded-xl bg-secondary-surface p-4 sm:min-h-[220px] sm:gap-5 sm:p-6">
        <div className="space-y-3"><Bar className="h-4 w-40 max-w-full" /><Bar className="h-12 w-44 max-w-full" /><div className="space-y-1"><Bar className="h-3 w-3/4 max-w-full" /><Bar className="h-3 w-2/3 max-w-full" /></div></div>
      </div>
      <div className={`mt-4 grid gap-3 ${hasSecondaryAction ? "sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}><Bar className="h-11 rounded-xl" />{hasSecondaryAction && <Bar className="h-11 rounded-xl" />}</div>
    </SkeletonCard></section>
    <section data-skeleton-section="study-calendar" className="min-w-0 xl:col-span-4"><SkeletonCard className="h-full min-h-[360px] p-4 sm:p-6">
      <Bar className="h-5 w-32" />
      <div className="my-2 flex h-11 items-center justify-between"><Bar className="size-5" /><Bar className="h-4 w-28" /><Bar className="size-5" /></div>
      <div className="mb-2 flex justify-around"><Bar className="h-3 w-8" /><Bar className="h-3 w-8" /><Bar className="h-3 w-8" /></div>
      <StudyCalendarPlotSkeleton />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Bar className="h-11 w-32" /><Bar className="h-3 w-24" /></div>
    </SkeletonCard></section>
  </div>;
}
