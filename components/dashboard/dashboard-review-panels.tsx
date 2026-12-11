"use client";

import Link from "next/link";
import { useState, useTransition, type ComponentProps } from "react";
import { retryDashboardReview } from "@/actions/dashboard-review";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button, buttonClassNames } from "@/components/ui/button";
import {
  dashboardHeadingClass,
  dashboardReviewActionClass, dashboardReviewActionsClass, dashboardReviewBreakdownClass, dashboardReviewCategories,
  dashboardReviewCategoryClass, dashboardReviewCountClass, dashboardReviewCountPhraseClass, dashboardReviewCountUnitClass,
  dashboardReviewFocusClass, dashboardReviewFocusHeadingClass, dashboardReviewLabelClass,
  dashboardReviewMeasureClass, dashboardReviewMessageClass, dashboardReviewMetadataClass, dashboardReviewNoticeClass,
  dashboardReviewNumberClass, dashboardReviewPairClass, dashboardReviewStackClass, dashboardReviewStatementClass, dashboardReviewUnitClass, dashboardReviewValueClass,
} from "./dashboard-layout";
import { formatReviewCardCount, getDashboardReviewPresentation, type DashboardReviewSummary } from "@/lib/dashboard/review-presentation";

export function TodayReview({ initialReview, className, reveal }: {
  initialReview: DashboardReviewSummary | null;
  className: string;
  reveal: Omit<ComponentProps<typeof ScrollReveal>, "children" | "className">;
}) {
  const [data, setData] = useState(initialReview);
  const [retrying, startRetry] = useTransition();
  const review = getDashboardReviewPresentation(data);
  const breakdown = review.state === "due" ? data?.categories : undefined;
  const revealClass = "grid min-w-0" + (reveal.enabled === false ? " invisible" : "");

  return (
    <div className={[className, dashboardReviewStackClass, breakdown && dashboardReviewPairClass].filter(Boolean).join(" ")}>
      <ScrollReveal {...reveal} className={revealClass}>
        <section className={dashboardReviewFocusClass} aria-labelledby="today-review-heading" aria-busy={retrying}>
          <h2 id="today-review-heading" className={dashboardReviewFocusHeadingClass}>Today’s Review</h2>
          <p className={dashboardReviewStatementClass}>
            <span className={dashboardReviewNumberClass}>
              <span className={dashboardReviewCountClass}>{review.count?.toLocaleString("en-US") ?? "—"}</span>{" "}
              <span className={dashboardReviewCountUnitClass}>{review.countUnit}</span>
            </span>{" "}
            {review.countPhrase && <span className={dashboardReviewCountPhraseClass}>{review.countPhrase}</span>}
          </p>
          {review.message && <p role={review.state === "unavailable" ? "alert" : undefined} className={dashboardReviewMessageClass + (review.state === "caught-up" ? " w-fit rounded-lg bg-success-bg px-3 py-2 text-success-text" : " text-muted")}>{review.message}</p>}
          <div className={dashboardReviewActionsClass}>
            {review.actions.map(({ href, label, variant }) => (
              <Link key={href} href={href} className={buttonClassNames({ variant, className: dashboardReviewActionClass })}>{label}</Link>
            ))}
            {review.state === "unavailable" && <Button className={dashboardReviewActionClass} disabled={retrying} onClick={() => startRetry(async () => {
              try { setData(await retryDashboardReview()); }
              catch { setData(null); }
            })}>{retrying ? "Retrying…" : "Try review again"}</Button>}
          </div>
        </section>
      </ScrollReveal>
      {breakdown && (
        <ScrollReveal {...reveal} className={revealClass} delay={reveal.sharedTriggerActive ? 0.12 : 0}>
          <section className={dashboardReviewBreakdownClass} aria-labelledby="review-breakdown-heading">
            <h2 id="review-breakdown-heading" className={dashboardHeadingClass}>Review Breakdown</h2>
            <dl className={dashboardReviewMetadataClass}>
              {dashboardReviewCategories.map(([category, label]) => {
                const [value, unit] = formatReviewCardCount(breakdown[category]).split(" ");
                return <div key={category} className={dashboardReviewCategoryClass}>
                  <dt className={dashboardReviewLabelClass}>{label}</dt>
                  <dd className={dashboardReviewMeasureClass}>
                    <span className={dashboardReviewValueClass}>{value}</span>{" "}
                    <span className={dashboardReviewUnitClass}>{unit}</span>
                  </dd>
                </div>;
              })}
            </dl>
            {breakdown.unclassified > 0 && <p className={dashboardReviewNoticeClass}>{breakdown.unclassified.toLocaleString("en-US")} unclassified due {breakdown.unclassified === 1 ? "card" : "cards"}</p>}
          </section>
        </ScrollReveal>
      )}
    </div>
  );
}
