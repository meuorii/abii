"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { EntranceReady } from "@/components/motion/learner-motion-context";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { MainPageHeroSkeleton } from "@/components/ui/main-page-skeletons";
import { DashboardGreeting } from "./dashboard-greeting";
import { TodayReview } from "./dashboard-review-panels";
import { StudyCalendar } from "./study-calendar";
import { DashboardCalendarSkeleton, DashboardReviewSkeleton } from "./dashboard-review-calendar-skeleton";
import { watchDashboardArtwork } from "./dashboard-artwork";
import { dashboardCalendarColumnClass, dashboardCardRevealClass, dashboardContainerClass, dashboardGridClass, dashboardHeroSlotClass, dashboardReviewColumnClass, dashboardWorkspaceClass } from "./dashboard-layout";
import type { DashboardReviewSummary } from "@/lib/dashboard/review-presentation";
import type { StudyCalendarInitialResult } from "@/lib/progress/study-calendar";

export function DashboardOverview({ firstName, studyTimezone, initialReview, initialStudyCalendar }: {
  firstName: string;
  studyTimezone: string;
  initialReview: DashboardReviewSummary | null;
  initialStudyCalendar: StudyCalendarInitialResult;
}) {
  const [calendarReady, setCalendarReady] = useState(initialStudyCalendar.status === "error");
  const markCalendarReady = useCallback(() => setCalendarReady(true), []);
  // The route supplies both settled results, including independent data failures.
  const [artwork, setArtwork] = useState<"pending" | "ready" | "failed">("pending");
  const [paired, setPaired] = useState<boolean | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => watchDashboardArtwork(hero.current?.querySelector<HTMLImageElement>(".abii-page-hero__mascot img") ?? null, setArtwork), []);
  useLayoutEffect(() => {
    const node = workspace.current;
    if (!node) return;
    // Follow the actual desktop container safeguard used by the CSS grid.
    const measure = () => setPaired(getComputedStyle(node).gridTemplateColumns.split(" ").length === 12);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    measure();
    observer?.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const ready = calendarReady && artwork !== "pending" && paired !== null;
  const reveal = {
    enabled: ready,
    inert: !ready,
    "aria-hidden": !ready || undefined,
    className: "col-start-1 row-start-1 min-w-0" + (ready ? "" : " invisible"),
    preset: "card" as const,
    amount: 0.01,
    rootMargin: "0px",
    revealOnFocus: true,
  };
  const cardReveal = { ...reveal, className: reveal.className + " " + dashboardCardRevealClass };
  const calendarRange = initialStudyCalendar.status === "success" ? initialStudyCalendar.data : undefined;
  const calendarDelay = initialReview && initialReview.dueCount > 0 ? 0.24 : 0.12;

  return (
    <div className={dashboardWorkspaceClass + " " + dashboardContainerClass} aria-busy={!ready}>
      {!ready && <span className="sr-only">Loading dashboard page</span>}
      <div ref={workspace} className={dashboardGridClass}>
        <div ref={hero} className={dashboardHeroSlotClass + " grid"}>
          <div className={reveal.className} inert={!ready} aria-hidden={!ready || undefined}>
            <EntranceReady ready={ready}>
            <AbiiPageHero
              variant="dashboard"
              headingId="dashboard-hero-title"
              eyebrow={<DashboardGreeting firstName={firstName} studyTimezone={studyTimezone} />}
              title={<h1 className="abii-hero-heading max-w-[490px]">What should you <span className="abii-hero-emphasis">study</span> today?</h1>}
              description={<p className="max-w-[520px]">Continue learning or review the cards due today.</p>}
              mascotSrc="/dashboard-hero/dashboard.png"
              mascotAlt="Abii the pink otter waving hello"
              priority
              className={artwork === "failed" ? "h-full [&_.abii-page-hero__mascot]:hidden" : "h-full"}
            />
            </EntranceReady>
          </div>
          {!ready && <MainPageHeroSkeleton variant="dashboard" className="col-start-1 row-start-1" />}
        </div>
        <div className={dashboardReviewColumnClass + " grid"}>
          <TodayReview className="col-start-1 row-start-1" initialReview={initialReview} reveal={reveal} />
          {!ready && <DashboardReviewSkeleton className="col-start-1 row-start-1" initialReview={initialReview} />}
        </div>
        <div className={dashboardCalendarColumnClass + " grid"}>
          <ScrollReveal {...cardReveal} delay={paired ? calendarDelay : 0}><StudyCalendar initialResult={initialStudyCalendar} onInitialReady={markCalendarReady} /></ScrollReveal>
          {!ready && <DashboardCalendarSkeleton className="col-start-1 row-start-1" range={calendarRange} />}
        </div>
      </div>
    </div>
  );
}
