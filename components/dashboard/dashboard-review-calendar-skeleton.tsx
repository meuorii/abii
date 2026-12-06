import { StudyCalendarPlotSkeleton } from "./study-calendar-skeleton";
import { SkeletonBlock } from "@/components/ui/skeleton";
import {
  dashboardCalendarColumnClass, dashboardCalendarFooterClass, dashboardCalendarHeaderClass, dashboardCalendarInspectSizeClass,
  dashboardCalendarLegendClass, dashboardCalendarLegendSquareClass, dashboardCalendarMetricLabelClass, dashboardCalendarMetricsClass,
  dashboardCalendarMetricValueClass, dashboardCardClass, dashboardReviewActionsClass,
  dashboardReviewBodyClass, dashboardReviewColumnClass, dashboardReviewCountClass, dashboardReviewMetadataClass,
  dashboardReviewNumberClass, dashboardReviewStructureClass,
} from "./dashboard-layout";
import type { StudyCalendarData } from "@/lib/progress/study-calendar";

export function DashboardReviewSkeleton({ className = "", hasMetadata = true }: { className?: string; hasMetadata?: boolean }) {
  return <section aria-hidden="true" data-skeleton-section="due-review" className={dashboardCardClass + " " + className}>
    <div className="flex h-6 items-center"><SkeletonBlock className="h-4 w-32 rounded" /></div>
    <div className={dashboardReviewStructureClass}>
    <div className={dashboardReviewNumberClass + " items-center!"}>
      <div className={dashboardReviewCountClass + " flex h-[1em] items-center"}><SkeletonBlock className="h-[.8em] w-[1.15em] rounded-lg" /></div>
      <SkeletonBlock className="h-6 w-20 rounded-full" />
    </div>
    <div className={dashboardReviewBodyClass}>
      {hasMetadata ? <div className={dashboardReviewMetadataClass}>
      {[0, 1, 2].map((item) => <div key={item}>
        <div className="flex h-4 items-center"><SkeletonBlock className="h-2.5 w-12 max-w-full rounded" /></div>
        <div className="mt-1 flex h-5 items-center"><SkeletonBlock className="h-3.5 w-11 max-w-full rounded" /></div>
      </div>)}
      </div> : <SkeletonBlock className="h-5 w-44 max-w-full rounded" />}
    </div>
    <div className={dashboardReviewActionsClass}>
      <SkeletonBlock className="h-11 w-36 max-w-full rounded-full @max-[280px]/card:w-full lg:max-xl:@min-[660px]/card:w-full" />
      {hasMetadata && <SkeletonBlock className="h-11 w-32 max-w-full rounded-full @max-[280px]/card:w-full lg:max-xl:@min-[660px]/card:w-full" />}
    </div>
    </div>
  </section>;
}

export function DashboardCalendarSkeleton({ className = "", range }: { className?: string; range?: Pick<StudyCalendarData, "start" | "end" | "month"> }) {
  return <section aria-hidden="true" data-skeleton-section="study-calendar" className={dashboardCardClass + " " + className}>
    <div className={dashboardCalendarHeaderClass}>
      <div className="flex h-6 items-center"><SkeletonBlock className="h-4 w-32 rounded" /></div>
      <div className="flex items-center">
        <SkeletonBlock className="size-11 shrink-0 rounded-lg" />
        <div className="grid h-11 w-24 place-items-center"><SkeletonBlock className="h-4 w-20 rounded" /></div>
        <SkeletonBlock className="size-11 shrink-0 rounded-lg" />
      </div>
    </div>
    <div className={dashboardCalendarMetricsClass}>
      {[0, 1, 2].map((item) => <div key={item} className="min-w-0">
        <div className={dashboardCalendarMetricLabelClass + " flex h-4 items-center"}><SkeletonBlock className="h-3 w-20 max-w-full rounded" /></div>
        <div className={dashboardCalendarMetricValueClass + " h-7 items-center!"}><SkeletonBlock className="h-5 w-7 rounded" /><SkeletonBlock className="h-2.5 w-6 rounded" /></div>
      </div>)}
    </div>
    <div className="mt-1 flex h-4 items-center"><SkeletonBlock className="h-2.5 w-10 rounded" /></div>
    <StudyCalendarPlotSkeleton range={range} />
    <div className={dashboardCalendarFooterClass}>
      <SkeletonBlock className={dashboardCalendarInspectSizeClass + " rounded-lg"} />
      <div className={dashboardCalendarLegendClass}>
        <SkeletonBlock className="h-2 w-[21px] rounded" />
        {[0, 1, 2, 3, 4].map((level) => <SkeletonBlock key={level} className={dashboardCalendarLegendSquareClass} />)}
        <SkeletonBlock className="h-2 w-[26px] rounded" />
      </div>
    </div>
  </section>;
}

export function DashboardReviewCalendarSkeleton({ range }: { range: Pick<StudyCalendarData, "start" | "end" | "month"> }) {
  return <>
    <DashboardReviewSkeleton className={dashboardReviewColumnClass} />
    <DashboardCalendarSkeleton className={dashboardCalendarColumnClass} range={range} />
  </>;
}
