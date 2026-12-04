"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { buttonClassNames } from "@/components/ui/button";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { StudyCalendar } from "@/components/dashboard/study-calendar";
import { DashboardReviewCalendarSkeleton } from "@/components/dashboard/dashboard-review-calendar-skeleton";
import { getDashboardReviewPresentation } from "@/lib/dashboard/review-presentation";
import type { StudyCalendarInitialResult } from "@/lib/progress/study-calendar";

export function DashboardReviewPanels({ dueCount, totalCards, initialStudyCalendar }: {
  dueCount: number;
  totalCards: number;
  initialStudyCalendar: StudyCalendarInitialResult;
}) {
  const [ready, setReady] = useState(initialStudyCalendar.status === "error");
  const markReady = useCallback(() => setReady(true), []);
  const rowRef = useRef<HTMLDivElement>(null);
  const review = getDashboardReviewPresentation({ dueCount, totalCards });
  if (review.state === "unavailable") return null;

  return <div className="relative">
    <div ref={rowRef} aria-hidden={!ready || undefined} className={ready ? "grid items-stretch gap-4 xl:grid-cols-12" : "invisible grid items-stretch gap-4 xl:grid-cols-12"}>
    <ScrollReveal enabled={ready} preset="card" sharedTriggerRef={rowRef} sharedTriggerBreakpoint={1280} className="h-full min-w-0 xl:col-span-8">
      <section className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-6" aria-labelledby="today-review-heading">
        <h2 id="today-review-heading" className="mb-4 text-base font-semibold tracking-[-.025em] text-foreground sm:text-lg">Today’s Review</h2>
        <div className="flex min-h-[190px] flex-1 flex-col justify-center gap-4 rounded-xl bg-secondary-surface p-4 sm:min-h-[220px] sm:gap-5 sm:p-6">
          <p className="text-xs font-medium leading-[1.35] text-primary sm:text-sm">{review.headline}</p>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="text-[40px] font-bold leading-none tracking-[-.06em] text-foreground tabular-nums sm:text-[56px]">{review.count}</span>
            <span className="text-lg font-semibold leading-tight text-foreground sm:text-2xl">{review.countLabel}</span>
          </div>
          <div className="space-y-1 text-[13px] leading-[1.45] text-muted sm:text-sm">
            {review.supportingCopy.map((line) => <p key={line}>{line}</p>)}
          </div>
        </div>
        <div className={`mt-4 grid grid-cols-1 gap-3 ${review.actions.length === 2 ? "sm:grid-cols-[3fr_2fr]" : ""}`}>
          {review.actions.map((action) => <Link key={action.href} href={action.href} className={buttonClassNames({
            variant: action.variant === "secondary" ? "outline" : "primary",
            size: "md",
            className: "min-h-11 w-full whitespace-normal text-sm",
          })}>
            {action.icon === "plus" && <Plus className="size-4" aria-hidden="true" />}
            {action.label}
            {action.label === "Start Due Review" && <span aria-hidden="true">→</span>}
          </Link>)}
        </div>
      </section>
    </ScrollReveal>
    <ScrollReveal enabled={ready} preset="card" sharedTriggerRef={rowRef} sharedTriggerBreakpoint={1280} className="h-full min-w-0 xl:col-span-4">
      <StudyCalendar initialResult={initialStudyCalendar} onInitialReady={markReady} />
    </ScrollReveal>
    </div>
    {!ready && <div className="absolute inset-0 z-10"><DashboardReviewCalendarSkeleton hasSecondaryAction={review.state === "due"} /></div>}
  </div>;
}
