import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { dashboardContainerClass, dashboardGridClass, dashboardHeroSlotClass, dashboardWorkspaceClass } from "@/components/dashboard/dashboard-layout";
import { DashboardReviewCalendarSkeleton } from "@/components/dashboard/dashboard-review-calendar-skeleton";
import { SkeletonBlock, SkeletonCard, SkeletonCircle } from "@/components/ui/skeleton";
import { progressEditorial as editorial, progressLayout, progressWorkspace } from "@/components/progress/progress-layout";
import Image from "next/image";
import { dashboardHeroHeightClass, getLearnerHeroMascotFrame } from "@/components/ui/abii-page-hero";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { studyDayKey } from "@/lib/badges/study-day";
import { studyCalendarPlaceholderRange } from "@/lib/progress/study-calendar";

type HeroVariant = "dashboard" | "subjects" | "review" | "progress" | "badges" | "settings" | "profile" | "notifications" | "admin";

function Bar({ className = "" }: { className?: string }) { return <SkeletonBlock className={`rounded-lg ${className}`} />; }
function Panel({ className = "", children }: { className?: string; children: React.ReactNode }) { return <SkeletonCard className={className}>{children}</SkeletonCard>; }

export function MainPageHeroSkeleton({ variant, className = "" }: { variant: HeroVariant; className?: string }) {
  const src = variant === "admin" ? "/dashboard-hero/admin/admin-overview.png" : variant === "dashboard" ? "/dashboard-hero/dashboard.png" : variant === "review" ? "/dashboard-hero/review.png" : variant === "progress" ? "/dashboard-hero/progress.png" : variant === "badges" ? "/dashboard-hero/badges.png" : variant === "settings" ? "/dashboard-hero/settings.png" : variant === "profile" ? "/dashboard-hero/profile-hero.png" : variant === "notifications" ? "/dashboard-hero/notifications.png" : "/dashboard-hero/my-subjects.png";
  const frame = getLearnerHeroMascotFrame(src);
  return <section data-skeleton-section="hero" aria-hidden="true" className={`relative isolate grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-stretch overflow-hidden rounded-2xl border border-border bg-secondary-surface sm:rounded-[20px] ${variant === "dashboard" ? dashboardHeroHeightClass : "min-h-[180px] sm:min-h-[240px] lg:min-h-[280px]"} ${className}`}>
    <div className="relative z-10 flex min-w-0 flex-col justify-center py-4 pl-4 pr-7 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8">
      {variant === "profile" ? <><Bar className="h-7 w-4/5 max-w-[340px] bg-border sm:h-9" /><Bar className="h-3 w-full max-w-[380px]" /><Bar className="h-3 w-4/5 max-w-[310px]" /></> : <><Bar className="h-3 w-24 bg-border" />{variant === "dashboard" || variant === "admin" ? <div className="space-y-1"><Bar className="h-7 w-full max-w-[490px] bg-border sm:h-11" /><Bar className="h-7 w-4/5 max-w-[390px] bg-border sm:h-11" /></div> : <Bar className="h-6 w-full max-w-[330px] bg-border sm:h-9" />}<Bar className="h-3 w-full max-w-[300px]" /><Bar className="h-3 w-4/5 max-w-[240px]" /></>}
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[60%] right-3 flex items-end justify-end sm:right-6 lg:right-8"><div className={`relative h-[88%] w-auto max-w-full overflow-hidden ${variant === "admin" ? "max-sm:h-auto max-sm:w-full max-sm:max-h-[88%]" : ""} sm:h-[90%] sm:max-w-none`} style={{ aspectRatio: frame.aspectRatio }}>{variant === "dashboard" ? <SkeletonBlock className="h-full w-full rounded-t-[40%]" /> : <Image src={src} alt="" width={frame.width} height={frame.height} sizes="(max-width: 639px) 40vw, 420px" className={`absolute max-w-none ${frame.fit === "contain" ? "object-contain object-bottom" : "object-cover object-bottom"}`} style={frame.imageStyle} />}</div></div>
  </section>;
}

export function DashboardSkeleton() {
  return <div className={dashboardWorkspaceClass + " " + dashboardContainerClass}>
    <div className={dashboardGridClass}>
      <MainPageHeroSkeleton variant="dashboard" className={dashboardHeroSlotClass} />
      <DashboardReviewCalendarSkeleton range={studyCalendarPlaceholderRange(studyDayKey(new Date()))} />
    </div>
  </div>;
}

export function SubjectsSkeleton() {
  return <WorkspaceSkeleton kind="folders" tabs="library" />;
}

function ProgressHeadingSkeleton() {
  return <div className="grid min-w-0 gap-2"><Bar className="h-6 w-44 max-w-full" /><Bar className="h-5 w-72 max-w-full" /></div>;
}

function ProgressMetricSkeleton() {
  return <div className="grid min-w-0 gap-2">
    <Bar className="h-5 w-32 max-w-full" />
    <Bar className={progressLayout.metricValue + " h-[1em] w-[1.8em] max-w-full"} />
  </div>;
}

function ProgressTabsSkeleton({ insights = false, selected = 0 }: { insights?: boolean; selected?: 0 | 1 }) {
  return <div className={editorial.tabs}>
    {[0, 1].map((index) => <div key={index} className={editorial.tab + " grid place-items-center" + (index === selected ? " bg-secondary-surface" : "")}>
      <Bar className={insights ? "h-4 w-24 max-w-full" : "h-4 w-16 max-w-full"} />
    </div>)}
  </div>;
}

function ProgressBreakdownRowSkeleton({ topic }: { topic: boolean }) {
  return <div className={editorial.splitRow}>
    <div className={editorial.entry}>
      <Bar className="h-6 w-48 max-w-full" />
      {topic && <Bar className="h-5 w-32 max-w-full" />}
      <div className={editorial.inlineMetadata}><Bar className="h-5 w-56 max-w-full" /></div>
      <div className={topic ? editorial.topicStats : editorial.desktopStats}>
        {Array.from({ length: topic ? 2 : 4 }, (_, index) => <div key={index} className={editorial.stat}>
          <Bar className="h-5 w-16 max-w-full" />
          <Bar className={editorial.statValue + " h-[1em] w-[2em] max-w-full"} />
        </div>)}
      </div>
    </div>
    <div className={editorial.masteryPanel + (topic ? "" : " " + editorial.masteryPair)}>
      <div className={editorial.stat}>
        <Bar className="h-5 w-17 max-w-full" />
        <Bar className={editorial.masteryValue + " h-[1em] w-[2em] max-w-full"} />
      </div>
      {!topic && <div className={editorial.stat + " " + editorial.metricDivider}>
        <Bar className="h-5 w-17 max-w-full" />
        <Bar className={editorial.masteryValue + " h-[1em] w-[2em] max-w-full"} />
      </div>}
      <div className={editorial.track + " col-span-full"} />
      <Bar className="col-span-full h-5 w-40 max-w-full" />
    </div>
    <div className={editorial.navigation + " " + editorial.splitNavigation}><Bar className="h-4 w-26 max-w-full" /></div>
  </div>;
}

export function ProgressSkeleton({ breakdownTab = "subjects", insightsTab = "practice", showTopicFilter = false }: {
  breakdownTab?: "subjects" | "topics";
  insightsTab?: "practice" | "sessions";
  showTopicFilter?: boolean;
}) {
  const p = progressLayout;
  return <div className="@container/progress">
    <div className={progressWorkspace}>
      <MainPageHeroSkeleton variant="progress" />
      <div className={p.band}>
        <section data-skeleton-section="learning-overview" className={p.overview + " " + p.card}>
          <ProgressHeadingSkeleton />
          <div className={p.donutGroup}>
            <div className={p.donut}>
              <div className="absolute inset-[1%] rounded-full border-[clamp(12px,3cqi,24px)] border-secondary-surface" />
              <div className="absolute inset-0 grid content-center justify-items-center gap-2">
                <Bar className={p.metricValue + " h-[1em] w-[1.8em]"} />
                <Bar className="h-5 w-24" />
              </div>
            </div>
            <Bar className="mx-auto h-5 w-56 max-w-full @[32rem]/progress-card:mx-0" />
          </div>
          <div className={p.metricPair + " " + p.divider}><ProgressMetricSkeleton /><ProgressMetricSkeleton /></div>
          <Bar className={p.disclosure + " w-full"} />
        </section>
        <section data-skeleton-section="study-activity" className={p.activity + " " + p.card}>
          <div className={p.header}>
            <ProgressHeadingSkeleton />
            <div className={p.periods}>{[0, 1, 2].map((period) => <Bar key={period} className={p.period + " @[34rem]/progress-card:w-16"} />)}</div>
          </div>
          <div className={p.metricPair}><ProgressMetricSkeleton /><ProgressMetricSkeleton /></div>
          <div className="grid min-w-0 gap-3">
            <div className={p.plot + " mx-4 flex flex-col justify-evenly border-b border-l border-border"}>{[0, 1, 2, 3, 4].map((line) => <div key={line} className="border-t border-border" />)}</div>
            <div className={p.legend}><Bar className="h-5 w-28" /><Bar className="h-5 w-32" /></div>
            <Bar className={p.disclosure + " w-full"} />
          </div>
        </section>
      </div>
      <section data-skeleton-section="learning-breakdown" className={editorial.card}>
        <div className={editorial.header}><ProgressHeadingSkeleton /><ProgressTabsSkeleton selected={breakdownTab === "topics" ? 1 : 0} /></div>
        <div className={editorial.collection}>
          {breakdownTab === "topics" && showTopicFilter && <div className="grid w-full max-w-sm gap-2"><Bar className="h-5 w-20" /><Bar className="h-11 w-full" /></div>}
          <div className={editorial.list}>
            {[0, 1, 2].map((row) => <ProgressBreakdownRowSkeleton key={row} topic={breakdownTab === "topics"} />)}
          </div>
          <LearnerPaginationSkeleton editorial />
        </div>
      </section>
      <section data-skeleton-section="study-insights" className={editorial.card}>
        <div className={editorial.header}><ProgressHeadingSkeleton /><ProgressTabsSkeleton insights selected={insightsTab === "sessions" ? 1 : 0} /></div>
        {insightsTab === "sessions" ? <div className={editorial.collection}>
          <ProgressHeadingSkeleton />
          <div className={editorial.list}>
            {[0, 1].map((row) => <div key={row} className={editorial.splitRow}>
              <div className={editorial.entry}><Bar className="h-5 w-40 max-w-full" /><Bar className="h-5 w-52 max-w-full" /></div>
              <div className={editorial.sessionAccuracy}>
                <Bar className="h-5 w-28 max-w-full" />
                <Bar className={editorial.sessionValue + " h-[1em] w-[2em] max-w-full"} />
                <Bar className="h-5 w-20 max-w-full" />
              </div>
            </div>)}
          </div>
          <div className={editorial.footer}><Bar className="h-11 w-28 max-w-full rounded-xl" /></div>
        </div> : <div className={editorial.practice}>
          <div className={editorial.practiceColumn}>
            <ProgressHeadingSkeleton />
            <div className={editorial.list}>
              {[0, 1].map((row) => <div key={row} className={editorial.practiceRow}>
                <div className={editorial.entry}><Bar className="h-5 w-64 max-w-full" /><Bar className="h-5 w-28 max-w-full" /></div>
                <div className={editorial.practiceMetrics}>
                  <Bar className={editorial.incorrectCount + " h-[1em] w-[5.5em] max-w-full"} />
                  <Bar className="h-5 w-24 max-w-full" />
                </div>
                <div className={editorial.navigation}><Bar className="h-4 w-26 max-w-full" /></div>
              </div>)}
            </div>
          </div>
          <div className={editorial.revisit}>
            <ProgressHeadingSkeleton />
            <div className={editorial.revisitList}>
              {[0, 1, 2].map((row) => <div key={row} className={editorial.revisitRow}>
                <Bar className="h-5 w-32 max-w-full" />
                <Bar className="h-5 w-24 max-w-full" />
                <div className={editorial.track} />
              </div>)}
            </div>
            <div className={editorial.footer + " mt-auto"}><Bar className="h-11 w-36 max-w-full rounded-xl" /></div>
          </div>
        </div>}
      </section>
    </div>
  </div>;
}

export function SettingsSkeleton() {
  return <div className="mx-auto w-full min-w-0 space-y-4 p-4 sm:space-y-5 sm:p-6 xl:px-6 xl:py-7">
    <MainPageHeroSkeleton variant="settings" />
    <div data-skeleton-section="settings-workspace" aria-hidden="true" className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-12">
      <section data-skeleton-section="study-preferences" className="min-w-0 lg:col-span-6"><Panel className="flex h-full flex-col p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-40"/><Bar className="h-3 w-56 max-w-full"/></div></div><div className="mt-5 flex flex-1 flex-col gap-4">{[0,1].map(i=><div key={i} className="space-y-2"><Bar className="h-3 w-40"/><Bar className="h-11 w-full rounded-xl"/></div>)}<div><Bar className="h-3 w-32"/><Bar className="mt-2 h-3 w-full max-w-xl"/><Bar className="mt-2 h-11 w-full rounded-xl"/></div><div className="mt-auto flex justify-end border-t border-border pt-4"><Bar className="h-11 w-36 rounded-xl"/></div></div></Panel></section>
      <div className="grid min-w-0 gap-3 sm:gap-4 lg:col-span-6 lg:grid-rows-2">
        <section data-skeleton-section="quiz-sound-effects"><Panel className="flex h-full flex-col p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-40"/><Bar className="h-3 w-56 max-w-full"/></div></div><div className="mt-5 flex flex-1 flex-col"><div className="flex items-center justify-between gap-3"><div className="space-y-2"><Bar className="h-3 w-32"/><Bar className="h-3 w-20"/></div><Bar className="h-7 w-12 rounded-full"/></div><Bar className="mt-4 h-2 w-full rounded-full"/><div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-3">{[0,1,2].map(i=><Bar key={i} className="h-9 rounded-xl"/>)}</div></div></Panel></section>
        <section data-skeleton-section="data-privacy"><Panel className="h-full p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-36"/><Bar className="h-3 w-56 max-w-full"/></div></div><div className="mt-5 divide-y divide-border rounded-xl border border-border px-3.5 sm:px-4">{[0,1].map(i=><div key={i} className="flex min-h-[92px] items-center gap-3 py-4"><Bar className="h-10 w-10 shrink-0 rounded-xl"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3 w-40"/><Bar className="h-3 w-full max-w-[300px]"/></div><Bar className="h-10 w-20 shrink-0 rounded-xl"/></div>)}</div></Panel></section>
      </div>
    </div>
    <section data-skeleton-section="notification-preferences" aria-hidden="true"><Panel className="p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-48"/><Bar className="h-3 w-64 max-w-full"/></div></div><Bar className="mt-4 h-3 w-80 max-w-full"/><div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4">{[0,1].map(group=><div key={group} className="rounded-xl border border-border p-3.5 sm:p-4"><Bar className="mb-3 h-4 w-40"/><div className="divide-y divide-border rounded-xl border border-border px-3.5 sm:px-4">{[0,1,2,3,4].map(row=><div key={row} className="flex min-h-[72px] items-center gap-3 py-3"><Bar className="h-9 w-9 shrink-0 rounded-xl"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3.5 w-44 max-w-full"/><Bar className="h-3 w-full max-w-[260px]"/></div><Bar className="h-7 w-12 shrink-0 rounded-full"/></div>)}</div></div>)}</div><div className="mt-4 flex justify-end border-t border-border pt-4"><Bar className="h-10 w-48 rounded-xl"/></div></Panel></section>
    <section data-skeleton-section="danger-zone" aria-hidden="true"><Panel className="p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-28"/><Bar className="h-3 w-72 max-w-full"/></div></div><div className="mt-4 grid items-stretch gap-3 sm:grid-cols-2 sm:gap-4">{[0,1].map(i=><div key={i} className="flex min-h-36 flex-col justify-between gap-4 rounded-xl border border-border bg-background p-4"><div className="flex gap-3"><Bar className="mt-1 h-5 w-5 shrink-0"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3 w-40"/><Bar className="h-3 w-full"/><Bar className="h-3 w-4/5"/></div></div><Bar className="h-10 w-36 rounded-xl"/></div>)}</div></Panel></section>
  </div>;
}

export function ProfileSkeleton() {
  return <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-4 px-4 py-4 pb-24 sm:space-y-5 sm:px-6 sm:py-6 xl:px-6 xl:py-7"><MainPageHeroSkeleton variant="profile"/>
    <section data-skeleton-section="account-overview" aria-hidden="true"><Panel className="p-4 sm:p-5"><Bar className="mb-4 h-4 w-36"/><div className="grid min-w-0 items-center gap-5 sm:grid-cols-12 sm:gap-6"><div className="flex min-w-0 items-center gap-4 sm:col-span-7"><SkeletonCircle className="h-16 w-16 shrink-0 bg-secondary-surface sm:h-[88px] sm:w-[88px]"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-5 w-48 max-w-full"/><Bar className="h-3 w-64 max-w-full"/><Bar className="h-3 w-36"/></div></div><div className="min-w-0 border-t border-border pt-4 sm:col-span-5 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"><Bar className="h-4 w-32"/><Bar className="mt-2 h-3 w-full max-w-[300px]"/><Bar className="mt-3 h-11 w-full rounded-xl"/><div className="mt-2 grid grid-cols-2 gap-2"><Bar className="h-9 rounded-xl"/><Bar className="h-9 rounded-xl"/></div></div></div></Panel></section>
    <div className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-12"><section data-skeleton-section="personal-information" className="min-w-0 lg:col-span-6"><Panel className="flex h-full flex-col p-4 sm:p-5"><div className="border-b border-border pb-4"><Bar className="h-4 w-44"/><Bar className="mt-2 h-3 w-56 max-w-full"/></div><div className="flex flex-1 flex-col gap-4 pt-4">{[0,1].map(i=><div key={i} className="space-y-2"><Bar className="h-3 w-28"/><Bar className="h-11 w-full rounded-xl"/><Bar className="h-3 w-56 max-w-full"/></div>)}<div className="mt-auto flex justify-end border-t border-border pt-4"><Bar className="h-11 w-32 rounded-xl"/></div></div></Panel></section>
      <section data-skeleton-section="password-security" className="min-w-0 lg:col-span-6"><Panel className="flex h-full flex-col p-4 sm:p-5"><div className="border-b border-border pb-4"><Bar className="h-4 w-44"/><Bar className="mt-2 h-3 w-64 max-w-full"/></div><div className="flex flex-1 flex-col gap-4 pt-4">{[0,1,2].map(i=><div key={i} className="space-y-2"><Bar className="h-3 w-32"/><Bar className="h-11 w-full rounded-xl"/></div>)}<div className="mt-auto border-t border-border pt-4"><Bar className="mb-3 h-3 w-72 max-w-full"/><Bar className="h-11 w-40 rounded-xl"/></div></div></Panel></section></div>
    <section data-skeleton-section="danger-zone" aria-hidden="true"><Panel className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="flex min-w-0 items-start gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="min-w-0 space-y-2"><Bar className="h-4 w-32"/><Bar className="h-3 w-80 max-w-full"/></div></div><Bar className="h-11 w-full rounded-xl sm:w-36"/></Panel></section>
  </div>;
}

export function NotificationsSkeleton() {
  return <div className="mx-auto w-full min-w-0 space-y-5 p-4 sm:space-y-6 sm:p-6 xl:px-6 xl:py-7">
    <MainPageHeroSkeleton variant="notifications" />
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 lg:grid-cols-12 lg:gap-4">
      <aside className="contents lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:flex lg:min-h-full lg:min-w-0 lg:flex-col lg:gap-4">
        <section data-skeleton-section="unread-summary" className="order-1 col-span-full min-w-0 lg:order-none"><div className="flex h-full flex-col rounded-2xl border border-border bg-secondary-surface p-4 sm:p-5"><div className="flex items-start gap-3"><Bar className="size-10 shrink-0 rounded-xl bg-surface"/><div className="space-y-2"><Bar className="h-4 w-40"/><Bar className="h-3 w-36"/></div></div><Bar className="mt-3 h-11 w-24"/><Bar className="mt-auto h-11 w-full rounded-xl"/></div></section>
        <section data-skeleton-section="notification-preferences" className="order-3 col-span-full min-w-0 lg:order-none"><Panel className="flex flex-col gap-4 p-4 sm:p-5"><div className="flex gap-3"><Bar className="size-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-5 w-40"/><Bar className="h-3 w-56 max-w-full"/></div></div><Bar className="h-14 w-full rounded-xl"/><Bar className="h-11 w-full rounded-xl"/></Panel></section>
        <section data-skeleton-section="notification-guide" className="order-4 col-span-full flex min-w-0 lg:order-none lg:flex-1"><Panel className="flex h-full min-h-full w-full flex-col p-4 sm:p-5"><Bar className="h-4 w-40 shrink-0"/><div className="mt-4 grid flex-1 grid-cols-1 gap-3 lg:grid-rows-[repeat(4,minmax(min-content,1fr))]">{[0,1,2,3].map((item)=><div key={item} className="flex min-h-20 items-center gap-3 rounded-xl bg-background p-3"><Bar className="size-9 shrink-0 rounded-lg bg-secondary-surface"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3 w-24"/><Bar className="h-3 w-4/5"/></div></div>)}</div></Panel></section>
      </aside>
      <section data-skeleton-section="notification-inbox" className="order-2 col-span-full min-w-0 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-1"><Panel className="flex h-full flex-col overflow-hidden p-0"><div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="space-y-2"><Bar className="h-5 w-44"/><Bar className="h-3 w-64 max-w-full"/></div><Bar className="h-10 w-36 rounded-xl"/></div><div className="flex flex-nowrap gap-1 overflow-hidden border-b border-border px-3 py-2">{[0,1,2,3,4,5].map((item)=><Bar key={item} className="h-10 w-20 shrink-0 rounded-xl"/>)}</div><div className="flex-1 divide-y divide-border">{[0,1,2,3,4,5].map((item)=><div key={item} className="flex gap-3 px-4 py-3.5"><Bar className="size-9 shrink-0 rounded-xl"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3.5 w-2/5"/><Bar className="h-3 w-4/5"/><Bar className="h-3 w-2/3"/></div><Bar className="size-9 shrink-0 rounded-lg"/></div>)}</div><LearnerPaginationSkeleton /></Panel></section>
    </div>
  </div>;
}
