import { StudyCalendarPlotSkeleton } from "./study-calendar-skeleton";
import { SkeletonBlock } from "@/components/ui/skeleton";
import { formatStudyDate } from "@/components/charts/learning-activity-options";
import {
  dashboardCalendarColumnClass, dashboardCalendarContextClass, dashboardCalendarFooterClass, dashboardCalendarFullMonthClass,
  dashboardCalendarHeaderClass, dashboardCalendarHeadingClass, dashboardCalendarInspectSizeClass, dashboardCalendarInspectVisualClass,
  dashboardCalendarLegendClass, dashboardCalendarLegendSquareClass, dashboardCalendarMetricLabelClass, dashboardCalendarMetrics, dashboardCalendarMetricsClass,
  dashboardCalendarMetricValueClass, dashboardCalendarNavButtonClass, dashboardCalendarNavClass, dashboardCalendarNavIconClass,
  dashboardCalendarPickerClass, dashboardCalendarPickerIconClass, dashboardCalendarSectionClass, dashboardCalendarShortMonthClass,
  dashboardCardClass, dashboardHeadingClass, dashboardMetricClass, dashboardMetricUnitClass,
  dashboardReviewActionClass, dashboardReviewActionsClass, dashboardReviewBreakdownClass, dashboardReviewCategories,
  dashboardReviewCategoryClass, dashboardReviewColumnClass, dashboardReviewCountClass, dashboardReviewCountPhraseClass, dashboardReviewCountUnitClass,
  dashboardReviewFocusClass, dashboardReviewFocusHeadingClass, dashboardReviewLabelClass, dashboardReviewMeasureClass,
  dashboardReviewMessageClass, dashboardReviewMetadataClass, dashboardReviewNoticeClass, dashboardReviewNumberClass,
  dashboardReviewPairClass, dashboardReviewStackClass, dashboardReviewStatementClass, dashboardReviewUnitClass, dashboardReviewValueClass,
} from "./dashboard-layout";
import { dashboardReviewDuePhrase, formatReviewCardCount, getDashboardReviewPresentation, type DashboardReviewSummary } from "@/lib/dashboard/review-presentation";
import type { StudyCalendarData } from "@/lib/progress/study-calendar";

function HeadingPlaceholder({ className = dashboardHeadingClass }: { className?: string }) {
  return <div className={className + " flex h-[1.25em] items-center"}><SkeletonBlock className="h-[.75em] w-36 max-w-full rounded" /></div>;
}

function ReviewTextPlaceholder({ className, text }: { className: string; text: string }) {
  return <div className={className + " relative w-fit max-w-full"}>
    <span className="invisible">{text}</span>
    <SkeletonBlock className="absolute! inset-x-0 top-[.22em] h-[.65em] rounded" />
  </div>;
}

export function DashboardReviewSkeleton({ className = "", initialReview }: { className?: string; initialReview?: DashboardReviewSummary | null }) {
  const review = initialReview === undefined ? undefined : getDashboardReviewPresentation(initialReview);
  const hasBreakdown = !review || review.state === "due";
  const actionLabels = review?.state === "unavailable" ? ["Try review again"] : review?.actions.map(({ label }) => label) ?? ["Start Due Review", "Custom Review"];
  const countText = review ? review.count?.toLocaleString("en-US") ?? "—" : "00";
  const countPhrase = review ? review.countPhrase : dashboardReviewDuePhrase;

  return <div aria-hidden="true" className={[className, dashboardReviewStackClass, hasBreakdown && dashboardReviewPairClass].filter(Boolean).join(" ")}>
    <section data-skeleton-section="due-review" className={dashboardReviewFocusClass}>
      <HeadingPlaceholder className={dashboardReviewFocusHeadingClass} />
      <div className={dashboardReviewStatementClass}>
        <div className={dashboardReviewNumberClass}>
          <ReviewTextPlaceholder className={dashboardReviewCountClass} text={countText} />
          <ReviewTextPlaceholder className={dashboardReviewCountUnitClass} text={review?.countUnit ?? "cards"} />
        </div>
        {countPhrase && <ReviewTextPlaceholder className={dashboardReviewCountPhraseClass} text={countPhrase} />}
      </div>
      {review?.message && <div className={dashboardReviewMessageClass + (review.state === "caught-up" ? " py-2" : "")}>
        <SkeletonBlock className="h-[1lh] w-44 max-w-full rounded" />
      </div>}
      <div className={dashboardReviewActionsClass}>
        {actionLabels.map((label) => <div key={label} className={dashboardReviewActionClass + " relative grid place-items-center px-4 font-semibold"}>
          <span className="invisible">{label}</span>
          <SkeletonBlock className="absolute! inset-0 rounded-full" />
        </div>)}
      </div>
    </section>
    {hasBreakdown && <section data-skeleton-section="review-breakdown" className={dashboardReviewBreakdownClass}>
      <HeadingPlaceholder />
      <div className={dashboardReviewMetadataClass}>
        {dashboardReviewCategories.map(([category, label]) => {
          const [value, unit] = formatReviewCardCount(initialReview?.categories[category] ?? 0).split(" ");
          return <div key={category} className={dashboardReviewCategoryClass}>
            <ReviewTextPlaceholder className={dashboardReviewLabelClass} text={label} />
            <div className={dashboardReviewMeasureClass}>
              <ReviewTextPlaceholder className={dashboardReviewValueClass} text={value} />
              <ReviewTextPlaceholder className={dashboardReviewUnitClass} text={unit} />
            </div>
          </div>;
        })}
      </div>
      {Boolean(initialReview?.categories.unclassified) && <div className={dashboardReviewNoticeClass}><SkeletonBlock className="h-[1lh] w-32 max-w-full rounded" /></div>}
    </section>}
  </div>;
}

export function DashboardCalendarSkeleton({ className = "", range }: { className?: string; range?: Pick<StudyCalendarData, "start" | "end" | "month"> }) {
  const fullMonth = range ? formatStudyDate(range.month + "-01", { month: "long", year: "numeric" }) : "Select month";
  const shortMonth = range ? formatStudyDate(range.month + "-01", { month: "short", year: "numeric" }) : fullMonth;
  return <section aria-hidden="true" data-skeleton-section="study-calendar" className={dashboardCardClass + " " + className}>
    <div className={dashboardCalendarHeaderClass}>
      <ReviewTextPlaceholder className={dashboardCalendarHeadingClass} text="Study Calendar" />
      <div className={dashboardCalendarNavClass}>
        <div className={dashboardCalendarNavButtonClass + " grid place-items-center"}><SkeletonBlock className={dashboardCalendarNavIconClass + " rounded"} /></div>
        <div className={dashboardCalendarPickerClass + " inline-flex items-center justify-center"}>
          <ReviewTextPlaceholder className={dashboardCalendarShortMonthClass} text={shortMonth} />
          <ReviewTextPlaceholder className={dashboardCalendarFullMonthClass} text={fullMonth} />
          <SkeletonBlock className={dashboardCalendarPickerIconClass + " rounded"} />
        </div>
        <div className={dashboardCalendarNavButtonClass + " grid place-items-center"}><SkeletonBlock className={dashboardCalendarNavIconClass + " rounded"} /></div>
      </div>
    </div>
    <div className={dashboardCalendarMetricsClass}>
      {dashboardCalendarMetrics.map(([metric, label]) => <div key={metric} className={dashboardMetricClass}>
        <ReviewTextPlaceholder className={dashboardCalendarMetricLabelClass} text={label} />
        <div className={dashboardCalendarMetricValueClass}><SkeletonBlock className="h-[1em] w-[.9em] max-w-full rounded" /><SkeletonBlock className={dashboardMetricUnitClass + " h-[1em] w-7 max-w-full rounded"} /></div>
      </div>)}
    </div>
    <div className={dashboardCalendarContextClass}><SkeletonBlock className="h-[1em] w-10 rounded" /></div>
    <div className={dashboardCalendarSectionClass}>
      <StudyCalendarPlotSkeleton range={range} />
      <div className={dashboardCalendarFooterClass}>
        <div className={dashboardCalendarInspectSizeClass}><SkeletonBlock className={dashboardCalendarInspectVisualClass} /></div>
        <div className={dashboardCalendarLegendClass}>
          <ReviewTextPlaceholder className="" text="Less" />
          {[0, 1, 2, 3, 4].map((level) => <SkeletonBlock key={level} className={dashboardCalendarLegendSquareClass} />)}
          <ReviewTextPlaceholder className="" text="More" />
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
