import { dashboardContainerClass, dashboardGridClass, dashboardHeroSlotClass, dashboardWorkspaceClass } from "@/components/dashboard/dashboard-layout";
import { DashboardReviewCalendarSkeleton } from "@/components/dashboard/dashboard-review-calendar-skeleton";
import { SkeletonBlock, SkeletonCard, SkeletonCircle } from "@/components/ui/skeleton";
import { SkeletonCollection, UnknownCollectionPlaceholder } from "@/components/ui/skeleton-collection";
import { FeaturedBadgesSkeletonContent } from "@/components/badges/featured-badges-skeleton-content";
import Image from "next/image";
import { dashboardHeroHeightClass, getLearnerHeroMascotFrame } from "@/components/ui/abii-page-hero";
import { LearnerStatCardSkeleton } from "@/components/ui/learner-stat-card";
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

type SubjectSkeletonIdentity = { id: string };
function SubjectCards({ items = null, visibleLimit }: { items?: readonly SubjectSkeletonIdentity[] | null; visibleLimit?: number }) {
  return <SkeletonCollection items={items} visibleLimit={visibleLimit} className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4" unknownClassName="sm:px-2" getKey={(item) => item.id} renderItem={() => <Panel className="min-h-[160px] rounded-[18px] p-4 sm:p-5"><div className="flex min-w-0 items-center gap-3"><Bar className="h-11 w-11 shrink-0 rounded-xl bg-secondary-surface"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-4 w-3/4"/><Bar className="h-3 w-1/2"/></div><Bar className="h-8 w-8 shrink-0 rounded-lg"/></div><Bar className="mt-5 h-2.5 w-full rounded-full"/><div className="mt-4 flex items-center justify-between"><Bar className="h-3 w-24"/><Bar className="h-8 w-8 rounded-lg"/></div></Panel>} />;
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
  return <div className="space-y-5 p-4 sm:space-y-7 sm:p-6 xl:p-7"><MainPageHeroSkeleton variant="subjects"/><section data-skeleton-section="statistics" aria-hidden="true" className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4 lg:gap-4">{[0,1,2,3].map(i=><LearnerStatCardSkeleton key={i} detail={false} />)}</section><section data-skeleton-section="subject-controls" className="space-y-4"><div className="grid grid-cols-1 gap-3 sm:grid-cols-12"><Bar className="h-11 w-full rounded-xl sm:col-span-6"/><Bar className="h-11 w-full rounded-xl sm:col-span-3"/><Bar className="h-11 w-full rounded-xl sm:col-span-3"/></div></section><section data-skeleton-section="collections"><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"><Panel className="min-h-[168px]"><Bar className="h-10 w-10 rounded-xl"/><Bar className="mt-4 h-4 w-3/5"/><Bar className="mt-3 h-3 w-1/2"/></Panel><div className="hidden sm:block"><UnknownCollectionPlaceholder className="min-h-[168px] rounded-2xl border border-border bg-surface p-4" /></div></div></section><section data-skeleton-section="subject-grid"><SubjectCards/></section></div>;
}

export function ReviewSkeleton() {
  return <div className="space-y-6 p-4 sm:p-6 xl:p-7">
    <MainPageHeroSkeleton variant="review" />
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-12 xl:gap-4">
      <section data-skeleton-section="review-overview" aria-hidden="true" className="order-1 grid min-w-0 grid-cols-2 items-stretch gap-3 lg:col-span-2 lg:grid-cols-4 xl:col-span-12">{[0,1,2,3].map(i=><LearnerStatCardSkeleton key={i} />)}</section>
      <section data-skeleton-section="today-practice" aria-hidden="true" className="order-2 min-w-0 xl:col-span-8 xl:col-start-1 xl:row-start-2"><Panel className="h-full min-h-[260px]"><Bar className="h-5 w-40"/><Bar className="mt-5 h-14 w-full rounded-xl"/><div className="mt-4 flex gap-2"><Bar className="h-10 w-32 rounded-full"/><Bar className="h-10 w-32 rounded-full"/></div></Panel></section>
      <section data-skeleton-section="review-progress" aria-hidden="true" className="order-3 min-w-0 sm:col-span-2 xl:order-none xl:col-span-4 xl:col-start-9 xl:row-start-2"><Panel className="h-full min-h-[260px]"><Bar className="h-5 w-40"/><Bar className="mx-auto mt-4 h-40 w-40 rounded-full"/><Bar className="mx-auto mt-3 h-3 w-32"/></Panel></section>
      <section data-skeleton-section="due-review-queue" aria-hidden="true" className="order-4 min-w-0 sm:col-span-2 xl:col-span-12 xl:col-start-1 xl:row-start-3"><Panel className="min-h-[400px]"><div className="flex items-start gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl"/><div className="min-w-0 flex-1 space-y-2"><Bar className="h-5 w-44 max-w-full"/><Bar className="h-3 w-72 max-w-full"/></div><Bar className="h-7 w-16 rounded-full"/></div><div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3"><Bar className="h-16 rounded-xl"/><Bar className="h-16 rounded-xl"/><Bar className="h-16 rounded-xl"/></div><div className="mt-4 flex flex-wrap gap-2"><Bar className="h-9 w-14 rounded-full"/><Bar className="h-9 w-24 rounded-full"/><Bar className="h-9 w-32 rounded-full"/><Bar className="h-9 w-28 rounded-full"/></div><div className="mt-3 space-y-2 rounded-xl border border-border p-3"><Bar className="h-12 w-full rounded-lg"/><Bar className="h-12 w-full rounded-lg"/></div><div className="mt-4 rounded-xl border border-border bg-background p-4"><Bar className="h-4 w-40"/><Bar className="mt-2 h-3 w-full max-w-3xl"/><Bar className="mt-2 h-3 w-4/5 max-w-2xl"/></div></Panel></section>
      <section data-skeleton-section="continue-learning" aria-hidden="true" className="order-5 min-w-0 sm:col-span-2 xl:col-span-12 xl:col-start-1 xl:row-start-4"><Panel className="min-h-[184px]"><div className="flex items-center justify-between gap-3"><Bar className="h-5 w-40"/><Bar className="h-3 w-32"/></div><div className="mt-4 flex min-h-[104px] items-center gap-3 rounded-xl bg-background p-4"><Bar className="h-9 w-9 shrink-0 rounded-full"/><div className="flex-1 space-y-2"><Bar className="h-4 w-40"/><Bar className="h-3 w-64 max-w-full"/></div><Bar className="h-9 w-32 rounded-full"/></div></Panel></section>
      <section data-skeleton-section="recent-subjects" aria-hidden="true" className="order-6 min-w-0 xl:col-span-6 xl:col-start-1 xl:row-start-5"><Panel className="h-full"><div className="flex justify-between"><Bar className="h-5 w-40"/><Bar className="h-4 w-24"/></div><UnknownCollectionPlaceholder className="mt-3"/></Panel></section>
      <section data-skeleton-section="review-by-topic" aria-hidden="true" className="order-7 min-w-0 sm:col-span-2 xl:order-none xl:col-span-6 xl:col-start-7 xl:row-start-5"><Panel className="h-full"><Bar className="h-5 w-44"/><UnknownCollectionPlaceholder className="mt-3"/></Panel></section>
    </div>
  </div>;
}

export function ProgressSkeleton() {
  return <div className="space-y-5 p-4 sm:p-6 xl:p-7">
    <MainPageHeroSkeleton variant="progress" />
    <section data-skeleton-section="summary" className="grid grid-cols-2 items-stretch gap-3 xl:grid-cols-5 xl:gap-4">{[0,1,2,3,4].map(i=><LearnerStatCardSkeleton key={i} className={i === 4 ? "col-span-2 xl:col-span-1" : ""} />)}</section>
    <div className="grid min-w-0 items-stretch gap-3 xl:grid-cols-12 xl:gap-4">
      <section data-skeleton-section="study-activity" className="min-w-0 xl:col-span-8">
        <Panel className="h-full sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><Bar className="h-5 w-36"/><Bar className="mt-2 h-3 w-48 max-w-full"/></div><Bar className="h-11 w-40 rounded-full"/></div>
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-4">{[0, 1].map((item) => <div key={item}><Bar className="h-3 w-28 max-w-full"/><Bar className="mt-2 h-7 w-12"/></div>)}</div>
          <div className="mt-3 flex h-56 flex-col justify-evenly border-b border-l border-border px-4 sm:h-64">{[0, 1, 2, 3, 4].map((line) => <Bar key={line} className="h-px w-full"/>)}</div>
          <div className="mt-3 flex flex-wrap justify-center gap-4"><Bar className="h-3 w-24"/><Bar className="h-3 w-28"/></div>
        </Panel>
      </section>
      <section data-skeleton-section="overall-mastery" className="min-w-0 xl:col-span-4"><Panel className="h-full min-h-[330px]"><Bar className="h-5 w-40"/><Bar className="mx-auto mt-6 h-56 w-56 rounded-full sm:h-64 sm:w-64"/><div className="mt-3 grid grid-cols-2 gap-3"><Bar className="h-14 rounded-xl"/><Bar className="h-14 rounded-xl"/></div></Panel></section>
      <section data-skeleton-section="subject-performance" className="min-w-0 xl:col-span-7"><Panel className="h-full"><Bar className="h-5 w-44"/><UnknownCollectionPlaceholder className="mt-2"/></Panel></section>
      <section data-skeleton-section="topic-mastery" className="min-w-0 xl:col-span-5"><Panel className="h-full"><Bar className="h-5 w-40"/><UnknownCollectionPlaceholder className="mt-2"/></Panel></section>
      <section data-skeleton-section="needs-more-practice" className="min-w-0 xl:col-span-6"><Panel className="h-full"><Bar className="h-5 w-44"/><UnknownCollectionPlaceholder className="mt-2"/></Panel></section>
      <section data-skeleton-section="recent-sessions" className="min-w-0 xl:col-span-6"><Panel className="h-full"><Bar className="h-5 w-40"/><UnknownCollectionPlaceholder className="mt-2"/></Panel></section>
      <section data-skeleton-section="featured-badges" className="min-w-0 xl:col-span-12"><FeaturedBadgesSkeletonContent surface="progress" /></section>
    </div>
  </div>;
}

export function SettingsSkeleton() {
  return <div className="mx-auto w-full min-w-0 space-y-4 p-4 sm:space-y-5 sm:p-6 xl:px-6 xl:py-7">
    <MainPageHeroSkeleton variant="settings" />
    <div data-skeleton-section="settings-workspace" aria-hidden="true" className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-12">
      <section data-skeleton-section="study-preferences" className="min-w-0 lg:col-span-6"><Panel className="flex h-full flex-col p-4 sm:p-5"><div className="flex items-center gap-3"><Bar className="h-10 w-10 shrink-0 rounded-xl bg-secondary-surface"/><div className="space-y-2"><Bar className="h-4 w-40"/><Bar className="h-3 w-56 max-w-full"/></div></div><div className="mt-5 flex flex-1 flex-col gap-4">{[0,1].map(i=><div key={i} className="space-y-2"><Bar className="h-3 w-40"/><Bar className="h-11 w-full rounded-xl"/></div>)}<div><Bar className="h-3 w-40"/><Bar className="mt-2 h-3 w-56 max-w-full"/><div className="mt-3 grid grid-cols-2 gap-3"><Bar className="h-16 rounded-xl"/><Bar className="h-16 rounded-xl"/></div></div><div><Bar className="h-3 w-32"/><Bar className="mt-2 h-3 w-full max-w-xl"/><Bar className="mt-2 h-11 w-full rounded-xl"/></div><div className="mt-auto flex justify-end border-t border-border pt-4"><Bar className="h-11 w-36 rounded-xl"/></div></div></Panel></section>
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
