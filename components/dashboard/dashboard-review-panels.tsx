"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { retryDashboardReview } from "@/actions/dashboard-review";
import { Button, buttonClassNames } from "@/components/ui/button";
import {
  dashboardCardClass, dashboardHeadingClass, dashboardReviewActionsClass, dashboardReviewBodyClass,
  dashboardReviewCountClass, dashboardReviewMetadataClass, dashboardReviewNumberClass, dashboardReviewStructureClass,
  dashboardReviewValueClass,
} from "./dashboard-layout";
import { formatReviewCardCount, getDashboardReviewPresentation, type DashboardReviewSummary } from "@/lib/dashboard/review-presentation";

const reviewActionClass = "rounded-full! text-center";

export function TodayReview({ initialReview }: { initialReview: DashboardReviewSummary | null }) {
  const [data, setData] = useState(initialReview);
  const [retrying, startRetry] = useTransition();
  const review = getDashboardReviewPresentation(data);
  const categories = data?.categories;

  return (
    <section className={dashboardCardClass} aria-labelledby="today-review-heading" aria-busy={retrying}>
      <h2 id="today-review-heading" className={dashboardHeadingClass}>Today’s Review</h2>
      <div className={dashboardReviewStructureClass}>
        <div className={dashboardReviewNumberClass}>
          <span className={dashboardReviewCountClass + " wrap-anywhere"}>{review.count?.toLocaleString("en-US") ?? "—"}</span>
          <span className="rounded-full bg-secondary-surface px-3 py-1 text-xs font-medium text-foreground">{review.countLabel}</span>
        </div>
        <div className={dashboardReviewBodyClass}>
          {review.state === "due" && categories && (
            <>
              <dl className={dashboardReviewMetadataClass}>
                {([["New cards", categories.new], ["Scheduled", categories.scheduled], ["Practice", categories.practice]] as const).map(([label, count]) => (
                  <div key={label} className="min-w-0">
                    <dt className="wrap-anywhere">{label}</dt>
                    <dd className={dashboardReviewValueClass}>{formatReviewCardCount(count)}</dd>
                  </div>
                ))}
              </dl>
              {categories.unclassified > 0 && <p className="mt-2 text-xs text-muted">{categories.unclassified.toLocaleString("en-US")} unclassified due {categories.unclassified === 1 ? "card" : "cards"}</p>}
            </>
          )}
          {review.message && <p role={review.state === "unavailable" ? "alert" : undefined} className={review.state === "caught-up" ? "w-fit rounded-lg bg-success-bg px-3 py-2 text-sm text-success-text" : "text-sm text-muted"}>{review.message}</p>}
        </div>
        <div className={dashboardReviewActionsClass}>
          {review.actions.map(({ href, label, variant }) => (
            <Link key={href} href={href} className={buttonClassNames({ variant, className: reviewActionClass })}>{label}</Link>
          ))}
          {review.state === "unavailable" && <Button className={reviewActionClass} disabled={retrying} onClick={() => startRetry(async () => {
            try { setData(await retryDashboardReview()); }
            catch { setData(null); }
          })}>{retrying ? "Retrying…" : "Try review again"}</Button>}
        </div>
      </div>
    </section>
  );
}
