import { StudyCalendarPlotSkeleton } from "./study-calendar-skeleton";
import { SkeletonBlock } from "@/components/ui/skeleton";
import {
  dashboardCalendarColumnClass, dashboardCalendarContextClass, dashboardCalendarFooterClass, dashboardCalendarHeaderClass,
  dashboardCalendarInspectSizeClass, dashboardCalendarLegendClass, dashboardCalendarLegendSquareClass, dashboardCalendarMetricsClass,
  dashboardCalendarMetricValueClass, dashboardCalendarNavButtonClass, dashboardCalendarNavClass, dashboardCalendarSectionClass,
  dashboardCardClass, dashboardHeadingClass, dashboardMetricClass, dashboardMetricLabelClass, dashboardMetricUnitClass,
  dashboardReviewActionClass, dashboardReviewActionsClass, dashboardReviewBreakdownClass, dashboardReviewBreakdownHeadingClass,
  dashboardReviewCategoryClass, dashboardReviewColumnClass, dashboardReviewCountClass, dashboardReviewCountLabelClass,
  dashboardReviewFocusClass, dashboardReviewMeasureClass, dashboardReviewMessageClass, dashboardReviewMetadataClass,
  dashboardReviewNoticeClass, dashboardReviewNumberClass, dashboardReviewPairClass, dashboardReviewStackClass, dashboardReviewValueClass,
} from "./dashboard-layout";
import { getDashboardReviewPresentation, type DashboardReviewSummary } from "@/lib/dashboard/review-presentation";
import type { StudyCalendarData } from "@/lib/progress/study-calendar";

function HeadingPlaceholder() {
  return <div className={dashboardHeadingClass + " flex h-[1.25em] items-center"}><SkeletonBlock className="h-[.75em] w-36 max-w-full rounded" /></div>;
}

export function DashboardReviewSkeleton({ className = "", initialReview }: { className?: string; initialReview?: DashboardReviewSummary | null }) {
  const review = initialReview === undefined ? undefined : getDashboardReviewPresentation(initialReview);
  const hasBreakdown = !review || review.state === "due";
  const actionLabels = review?.state === "unavailable" ? ["Try review again"] : review?.actions.map(({ label }) => label) ?? ["Start Due Review", "Custom Review"];

  return <div aria-hidden="true" className={[className, dashboardReviewStackClass, hasBreakdown && dashboardReviewPairClass].filter(Boolean).join(" ")}>
    <section data-skeleton-section="due-review" className={dashboardReviewFocusClass}>
      <HeadingPlaceholder />
      <div className={dashboardReviewNumberClass}>
        <div className={dashboardReviewCountClass + " flex h-[1em] items-center"}><SkeletonBlock className="h-[.8em] w-[1.15em] max-w-full rounded-lg" /></div>
        <div className={dashboardReviewCountLabelClass + " flex h-[1lh] items-center"}><SkeletonBlock className="h-[1em] w-20 rounded" /></div>
      </div>
      {review?.message && <div className={dashboardReviewMessageClass + (review.state === "caught-up" ? " py-2" : "")}>
        <SkeletonBlock className="h-[1lh] w-44 max-w-full rounded" />
      </div>}
      <div className={dashboardReviewActionsClass}>
        {actionLabels.map((label) => <div key={label} className={dashboardReviewActionClass + " relative grid place-items-center px-4 font-semibold"}>
          <span className="invisible">{label}</span>
          <SkeletonBlock className="absolute inset-0 rounded-full" />
        </div>)}
      </div>
    </section>
    {hasBreakdown && <section data-skeleton-section="review-breakdown" className={dashboardReviewBreakdownClass}>
      <div className={dashboardReviewBreakdownHeadingClass + " flex h-[1.25em] items-center"}><SkeletonBlock className="h-[.75em] w-40 max-w-full rounded" /></div>
      <div className={dashboardReviewMetadataClass}>
        {[0, 1, 2].map((item) => <div key={item} className={dashboardReviewCategoryClass}>
          <div className={dashboardMetricLabelClass + " flex h-[1lh] min-w-0 max-w-full items-center"}><SkeletonBlock className="h-[1em] w-12 max-w-full rounded" /></div>
          <div className={dashboardReviewMeasureClass}>
            <SkeletonBlock className={dashboardReviewValueClass + " h-[1em] w-[.9em] rounded"} />
            <div className={dashboardMetricUnitClass + " flex h-[1lh] min-w-0 max-w-full items-center"}><SkeletonBlock className="h-[1em] w-7 max-w-full rounded" /></div>
          </div>
        </div>)}
      </div>
      {Boolean(initialReview?.categories.unclassified) && <div className={dashboardReviewNoticeClass}><SkeletonBlock className="h-[1lh] w-32 max-w-full rounded" /></div>}
    </section>}
  </div>;
}

export function DashboardCalendarSkeleton({ className = "", range }: { className?: string; range?: Pick<StudyCalendarData, "start" | "end" | "month"> }) {
  return <section aria-hidden="true" data-skeleton-section="study-calendar" className={dashboardCardClass + " " + className}>
    <div className={dashboardCalendarHeaderClass}>
      <HeadingPlaceholder />
      <div className={dashboardCalendarNavClass}>
        <SkeletonBlock className={dashboardCalendarNavButtonClass + " shrink-0 rounded-lg"} />
        <div className="grid min-h-12 w-28 min-w-0 place-items-center"><SkeletonBlock className="h-4 w-24 max-w-full rounded" /></div>
        <SkeletonBlock className={dashboardCalendarNavButtonClass + " shrink-0 rounded-lg"} />
      </div>
    </div>
    <div className={dashboardCalendarMetricsClass}>
      {[0, 1, 2].map((item) => <div key={item} className={dashboardMetricClass}>
        <div className={dashboardMetricLabelClass}><SkeletonBlock className="h-[1em] w-20 max-w-full rounded" /></div>
        <div className={dashboardCalendarMetricValueClass}><SkeletonBlock className="h-[1em] w-[.9em] max-w-full rounded" /><SkeletonBlock className={dashboardMetricUnitClass + " h-[1em] w-7 max-w-full rounded"} /></div>
      </div>)}
    </div>
    <div className={dashboardCalendarContextClass}><SkeletonBlock className="h-[1em] w-10 rounded" /></div>
    <div className={dashboardCalendarSectionClass}>
      <StudyCalendarPlotSkeleton range={range} />
      <div className={dashboardCalendarFooterClass}>
        <SkeletonBlock className={dashboardCalendarInspectSizeClass + " rounded-lg"} />
        <div className={dashboardCalendarLegendClass}>
          <SkeletonBlock className="h-3 w-6 rounded" />
          {[0, 1, 2, 3, 4].map((level) => <SkeletonBlock key={level} className={dashboardCalendarLegendSquareClass} />)}
          <SkeletonBlock className="h-3 w-8 rounded" />
        </div>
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
