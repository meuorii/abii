import Image from "next/image";
import { SkeletonBlock, SkeletonCard } from "@/components/ui/skeleton";
import { UnknownCollectionPlaceholder } from "@/components/ui/skeleton-collection";
import { QUIZ_MODES } from "@/lib/quiz/types";
import { getLearnerHeroMascotFrame } from "@/components/ui/abii-page-hero";
import { LearnerStatCardSkeleton } from "@/components/ui/learner-stat-card";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";

function HeroMascotSkeleton({ src = "/dashboard-hero/my-subjects.png" }: { src?: string }) {
  const frame = getLearnerHeroMascotFrame(src);
  return <div className="pointer-events-none absolute inset-y-0 left-[60%] right-3 flex items-end justify-end sm:right-6 lg:right-8"><div className="relative h-[88%] w-auto max-w-full overflow-hidden sm:h-[90%] sm:max-w-none" style={{ aspectRatio: frame.aspectRatio }}><Image src={src} alt="" width={frame.width} height={frame.height} sizes="(max-width: 639px) 40vw, 420px" className={`absolute max-w-none ${frame.fit === "contain" ? "object-contain object-bottom" : "object-cover object-bottom"}`} style={frame.imageStyle} /></div></div>;
}

function Bar({ className = "" }: { className?: string }) {
  return <SkeletonBlock className={`rounded-lg ${className}`} />;
}

function Panel({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  return <SkeletonCard className={className}>{children}</SkeletonCard>;
}

function StudyStatisticsSkeleton({ count, label, variant, detail = true }: { count: 2 | 3 | 4; label: string; variant?: "subject-detail" | "topic-detail"; detail?: boolean | number[] }) {
  const grid = count === 2 ? "grid-cols-2" : count === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";
  return <section data-skeleton-section="statistics" aria-label={label} aria-hidden="true" className={`grid items-stretch ${grid} gap-3 sm:gap-4`}>{Array.from({ length: count }, (_, index) => <LearnerStatCardSkeleton key={index} detail={Array.isArray(detail) ? detail.includes(index) : detail} progress={variant !== undefined && index === 3} supplementary={variant === "topic-detail" && index === 3 ? "mastery" : false} headerAction={variant === "topic-detail" && index === 3} />)}</section>;
}

function StudyHero({ kind = "detail" }: { kind?: "detail" | "folder" | "topic" }) {
  return <section data-skeleton-section="hero" aria-hidden="true" className="relative isolate grid min-h-[180px] grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-stretch overflow-hidden rounded-2xl border border-border bg-secondary-surface sm:min-h-[240px] sm:rounded-[20px] lg:min-h-[280px]">
    <div className="relative z-10 flex min-w-0 flex-col justify-center py-4 pl-4 pr-7 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8">
      {kind !== "detail" && <Bar className="h-3 w-24" />}
      <Bar className="h-7 w-4/5 max-w-[300px] bg-border sm:h-9" />
      <Bar className="h-3 w-full max-w-[360px]" />
      {kind === "detail" && <Bar className="h-3 w-2/3 max-w-[240px]" />}
    </div>
    <HeroMascotSkeleton />
  </section>;
}

function Breadcrumb({ count = 3 }: { count?: number }) {
  return <div aria-hidden="true" data-skeleton-section="breadcrumb" className="flex min-w-0 items-center gap-1.5 overflow-hidden text-xs sm:gap-2 sm:text-sm">
    <Bar className="size-11 shrink-0 sm:hidden" />
    {Array.from({ length: count }, (_, index) => <span key={index} className="hidden min-w-0 items-center gap-1.5 sm:flex sm:gap-2">{index > 0 && <Bar className="h-4 w-4 shrink-0 rounded-full" />}<Bar className={`h-3 ${index === count - 1 ? "w-24 max-w-[28vw]" : "w-20 max-w-[32vw]"}`} /></span>)}
  </div>;
}

export function SubjectDetailSkeleton() {
  return <div className="min-w-0 space-y-3 sm:space-y-4">
    <Breadcrumb count={2} />
    <StudyHero />
    <StudyStatisticsSkeleton count={4} label="Loading subject statistics" variant="subject-detail" detail={[3]} />
    <div data-skeleton-section="tabs" aria-hidden="true" className="flex min-w-0 gap-1 overflow-hidden border-b border-border">{[0, 1, 2, 3].map((tab) => <Bar key={tab} className="h-11 w-24 shrink-0 rounded-none" />)}</div>
    <section data-skeleton-section="topic-folders" aria-hidden="true" className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="space-y-2"><Bar className="h-5 w-28" /><Bar className="h-4 w-72 max-w-[80vw]" /></div><div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto"><Bar className="h-11 w-full rounded-xl sm:w-32" /><Bar className="h-11 w-full rounded-xl sm:w-32" /></div></div>
      <Bar className="h-11 w-full max-w-xl rounded-xl" />
      <UnknownCollectionPlaceholder className="rounded-2xl border border-border bg-surface p-4 sm:p-5" />
    </section>
    <section data-skeleton-section="topics" aria-hidden="true" className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Panel className="min-h-[168px] border-dashed"><Bar className="h-10 w-10 rounded-xl" /><Bar className="mt-4 h-4 w-3/5" /><Bar className="mt-3 h-3 w-1/2" /><Bar className="mt-4 h-4 w-28" /></Panel>
      <div className="hidden sm:block"><UnknownCollectionPlaceholder className="min-h-[168px] rounded-2xl border border-border bg-surface p-4" /></div>
    </section>
  </div>;
}

export function SubjectFolderDetailSkeleton() {
  return <div className="min-w-0 space-y-5">
    <Breadcrumb count={2} />
    <StudyHero kind="folder" />
    <StudyStatisticsSkeleton count={3} label="Loading subject folder statistics" detail={false} />
    <section data-skeleton-section="subject-controls" aria-hidden="true" className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="space-y-2"><Bar className="h-5 w-32" /><Bar className="h-4 w-72 max-w-[80vw]" /></div><div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto"><Bar className="h-11 w-full rounded-xl sm:w-32" /><Bar className="h-11 w-full rounded-xl sm:w-32" /></div></div>
      <Bar className="h-11 w-full max-w-xl rounded-xl" />
      <div className="flex justify-end gap-2"><Bar className="h-9 w-9 rounded-lg" /><Bar className="h-9 w-9 rounded-lg" /></div>
    </section>
    <section data-skeleton-section="subjects" aria-hidden="true"><UnknownCollectionPlaceholder className="min-h-32 rounded-2xl border border-border bg-surface p-4 sm:p-5" /><LearnerPaginationSkeleton /></section>
  </div>;
}

export function TopicFolderDetailSkeleton() {
  return <div className="min-w-0 space-y-4">
    <Breadcrumb count={3} />
    <StudyHero kind="topic" />
    <StudyStatisticsSkeleton count={2} label="Loading topic folder statistics" detail={false} />
    <section data-skeleton-section="topic-actions" aria-hidden="true" className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0 space-y-2"><Bar className="h-5 w-28" /><Bar className="h-4 w-72 max-w-[80vw]" /></div><Bar className="h-11 w-36 rounded-xl" /></div>
      <Bar className="h-11 w-full rounded-xl" />
    </section>
    <section data-skeleton-section="topics" aria-hidden="true"><UnknownCollectionPlaceholder className="min-h-32 rounded-2xl border border-border bg-surface p-4 sm:p-5" /><LearnerPaginationSkeleton /></section>
  </div>;
}

function FlashcardStudioListSkeleton() {
  return <ul className="space-y-4">{[0, 1, 2].map(card => <li key={card} data-skeleton-flashcard className="rounded-xl border border-border bg-surface p-4 sm:p-5">
    <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border pb-3"><Bar className="h-4 w-20"/><div className="flex gap-1"><Bar className="size-11 rounded-lg"/><Bar className="size-11 rounded-lg"/><Bar className="size-11 rounded-lg"/></div></div>
    <div className="mt-5 space-y-2"><Bar className="h-4 w-full max-w-[90%]"/><Bar className="h-4 w-3/5"/></div>
    <div className="mt-5 flex min-h-14 min-w-0 flex-wrap items-center gap-3 rounded-lg bg-secondary-surface p-4"><Bar className="h-3 w-12 shrink-0"/><Bar className="h-4 w-1/2 max-w-[260px] bg-border"/></div>
  </li>)}</ul>;
}

export function TopicDetailSkeleton() {
  return <div className="min-w-0 space-y-5">
    <Breadcrumb count={3} />
    <StudyHero kind="topic" />
    <StudyStatisticsSkeleton count={4} label="Loading topic statistics" variant="topic-detail" />
    <section data-skeleton-section="flashcard-controls" aria-hidden="true" className="min-w-0 space-y-4">
      <div className="flex items-end justify-between gap-2"><div className="space-y-2"><Bar className="h-5 w-32"/><Bar className="h-4 w-64 max-w-[60vw]"/></div><Bar className="h-4 w-20"/></div>
      <div className="grid min-w-0 grid-cols-4 gap-3 sm:grid-cols-12"><Bar className="col-span-4 h-11 w-full rounded-xl sm:col-span-5"/><Bar className="col-span-4 h-11 w-full rounded-xl sm:col-span-2"/><Bar className="col-span-2 h-11 w-full rounded-xl sm:col-span-2"/><Bar className="col-span-2 h-11 w-full rounded-xl sm:col-span-3"/></div>
    </section>
    <section data-skeleton-section="flashcards" aria-hidden="true"><FlashcardStudioListSkeleton /><LearnerPaginationSkeleton /></section>
  </div>;
}

export function ReviewSetupSkeleton() {
  return <div className="min-w-0 space-y-5">
    <div data-skeleton-section="breadcrumb" aria-hidden="true" className="flex items-center gap-2 text-xs sm:text-sm"><Bar className="h-3 w-16" /><Bar className="h-4 w-4 rounded-full" /><Bar className="h-3 w-24" /></div>
    <StudyHero kind="topic" />
    <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-12 lg:items-stretch lg:gap-4">
      <section data-skeleton-section="review-filter" aria-hidden="true" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-5"><Bar className="h-5 w-64 max-w-full" /><div className="mt-3 grid gap-2">{[0, 1].map((filter) => <div key={filter} data-skeleton-filter className="flex min-h-[76px] items-start gap-3 rounded-xl border border-border p-3"><Bar className="mt-0.5 h-4 w-4 shrink-0 rounded-full" /><div className="flex-1 space-y-2"><Bar className="h-4 w-40 max-w-full" /><Bar className="h-3 w-full" /><Bar className="h-3 w-2/3" /></div></div>)}</div><Bar className="mt-4 h-3 w-36"/><Bar className="mt-2 h-3 w-28"/></section>
      <section data-skeleton-section="scope" aria-hidden="true" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-7"><Bar className="h-5 w-48" /><div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{[0, 1, 2].map((scope) => <div key={scope} data-skeleton-scope className="flex min-h-16 items-center gap-3 rounded-xl border border-border p-3"><Bar className="h-4 w-4 shrink-0 rounded-full" /><Bar className="h-4 w-3/4" /></div>)}</div><UnknownCollectionPlaceholder className="mt-3 rounded-xl border border-border px-4" /></section>
      <section data-skeleton-section="quiz-modes" aria-hidden="true" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-8"><Bar className="h-5 w-48" /><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{QUIZ_MODES.map((mode) => <Panel key={mode} className="min-h-[132px]"><div className="flex w-full items-center justify-between"><Bar className="h-11 w-11 rounded-full" /><Bar className="h-6 w-20 rounded-full" /></div><Bar className="mt-2 h-4 w-36 max-w-full" /><Bar className="mt-2 h-3 w-full" /><Bar className="h-3 w-4/5" /></Panel>)}</div></section>
      <div className="grid min-w-0 gap-3 lg:col-span-4"><section data-skeleton-section="summary" aria-hidden="true" className="rounded-2xl border border-border bg-surface p-4 sm:p-5"><Bar className="h-4 w-32" /><div className="mt-4 space-y-3">{[0,1,2,3].map((row)=><div key={row} className="flex justify-between gap-3"><Bar className="h-3 w-24"/><Bar className="h-3 w-28"/></div>)}</div><Bar className="mt-5 h-12 w-full rounded-full"/></section><section data-skeleton-section="scope-mastery" aria-hidden="true" className="rounded-2xl border border-border bg-surface p-4 sm:p-5"><Bar className="h-4 w-32"/><Bar className="mt-2 h-3 w-40"/><Bar className="mt-4 h-3 w-28"/><Bar className="mt-2 h-2 w-full rounded-full"/><div className="mt-3 flex gap-2">{[0,1,2,3].map((item)=><Bar key={item} className="h-6 w-12 rounded-full"/>)}</div></section></div>
    </div>
  </div>;
}

function SessionProgressSkeleton() {
  return <section data-skeleton-section="session-sidebar" aria-hidden="true" className="min-w-0"><Panel className="min-h-[220px]"><Bar className="h-4 w-32" /><div className="mt-4 grid grid-cols-2 gap-2"><LearnerStatCardSkeleton size="compact"/><LearnerStatCardSkeleton size="compact"/></div><div className="mt-5 space-y-2"><Bar className="h-3 w-40"/><Bar className="h-2 w-full rounded-full"/></div><div className="mt-4 flex items-center gap-3 rounded-xl bg-background p-3"><Bar className="h-12 w-12 shrink-0 rounded-full bg-secondary-surface" /><Bar className="h-3 w-3/4" /></div></Panel></section>;
}

export function QuizSessionSkeleton() {
  return <div className="min-w-0 space-y-4">
    <div data-skeleton-section="session-nav" aria-hidden="true" className="flex min-h-9 min-w-0 items-center gap-2"><Bar className="size-11 shrink-0 sm:hidden" /><Bar className="hidden h-3 w-16 shrink-0 sm:block" /><Bar className="hidden h-4 w-4 shrink-0 rounded-full sm:block" /><Bar className="hidden h-3 w-28 max-w-[30vw] sm:block" /><Bar className="ml-auto h-9 w-24 shrink-0 rounded-full" /></div>
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
      <section data-skeleton-section="session-hero" aria-hidden="true" className="relative isolate order-1 grid min-h-[180px] grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-stretch overflow-hidden rounded-2xl border border-border bg-secondary-surface sm:min-h-[240px] sm:rounded-[20px] lg:col-span-12 lg:col-start-1 lg:row-start-1 lg:min-h-[280px]"><div className="relative z-10 flex min-w-0 flex-col justify-center py-4 pl-4 pr-7 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8"><Bar className="h-3 w-28"/><Bar className="h-7 w-4/5 max-w-[260px] bg-border sm:h-9"/><Bar className="h-3 w-full max-w-[220px]"/></div><HeroMascotSkeleton /></section>
      <section data-skeleton-section="question-progress" aria-hidden="true" className="order-2 flex min-h-12 items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 lg:col-span-12 lg:col-start-1 lg:row-start-2"><Bar className="h-3 w-16"/><Bar className="h-3 w-28"/><Bar className="h-2 flex-1 rounded-full"/><Bar className="h-3 w-10"/></section>
      <div className="order-3 grid min-w-0 grid-cols-1 items-stretch gap-4 lg:col-span-12 lg:col-start-1 lg:grid-cols-12"><aside className="order-2 flex min-w-0 flex-col gap-3 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:gap-4"><SessionProgressSkeleton /><section data-skeleton-section="adaptive-quiz-card" aria-hidden="true" className="min-w-0 lg:min-h-0 lg:flex-1"><Panel className="min-h-[180px] lg:h-full"><Bar className="h-4 w-24"/><div className="mt-4 flex flex-col gap-4"><UnknownCollectionPlaceholder className="h-16"/><UnknownCollectionPlaceholder className="h-16"/><UnknownCollectionPlaceholder className="h-16"/></div></Panel></section></aside>
      <section data-skeleton-section="question" aria-hidden="true" className="order-1 min-w-0 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-1"><Panel className="flex min-h-[390px] min-w-0 flex-col sm:p-6 lg:h-full">
        <div className="flex flex-wrap items-center gap-2"><Bar className="h-4 w-28" /><Bar className="h-5 w-24 rounded-full" /><Bar className="h-4 w-20 rounded-full" /></div>
        <Bar className="mt-7 h-6 w-4/5" /><Bar className="mt-3 h-6 w-2/3" />
        <div aria-hidden="true" className="mt-4 grid min-h-36 grid-cols-[40%_60%] overflow-hidden rounded-xl bg-secondary-surface md:mt-5 md:min-h-48 md:rounded-2xl">
          <Bar className="mx-auto aspect-[7/10] w-[92px] max-w-[80%] self-end rounded-t-full md:w-[125px]"/>
          <div className="min-w-0 space-y-1.5 self-center p-4 md:p-6">
            <Bar className="h-3 w-20 max-w-full"/><Bar className="h-[18px] w-4/5 md:h-6"/><Bar className="h-[13px] w-full md:h-[15px]"/>
          </div>
        </div>
        <Bar className="mt-5 h-4 w-28 md:mt-6"/>
        <div className="mt-3 space-y-3">
          {[0, 1].map((row) => <div key={row} className="flex min-h-[52px] min-w-0 items-center gap-3 rounded-xl border border-transparent bg-background px-3.5 py-2.5 md:min-h-14">
            <Bar className="size-7 shrink-0 rounded-full md:size-8"/><Bar className="h-4 min-w-0 flex-1"/><Bar className="size-5 shrink-0 rounded-full"/>
          </div>)}
        </div>
        <div className="mt-auto flex h-12 items-center gap-3"><Bar className="h-4 w-28"/><Bar className="h-4 w-20"/><Bar className="ml-auto h-11 w-36 rounded-full"/></div>
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><Bar className="h-10 w-28 rounded-full" /><Bar className="h-11 w-36 rounded-full" /></div>
      </Panel></section></div>
    </div>
  </div>;
}

const finishGridClass = "grid min-w-0 grid-cols-1 items-stretch gap-4 xl:grid-cols-12 [&>*]:min-w-0";

function CompletionHero() {
  return <section data-skeleton-section="completion-hero" aria-hidden="true" className="relative isolate grid min-h-[180px] grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-stretch overflow-hidden rounded-2xl border border-border bg-secondary-surface sm:min-h-[240px] sm:rounded-[20px] lg:min-h-[280px]"><div className="relative z-10 flex min-w-0 flex-col justify-center py-4 pl-4 pr-7 sm:py-6 sm:pl-6 sm:pr-8 lg:py-8 lg:pl-8"><Bar className="h-7 w-4/5 max-w-[340px] bg-border sm:h-10"/><Bar className="h-3 w-full max-w-[360px]"/><Bar className="h-3 w-2/3 max-w-[280px]"/></div><HeroMascotSkeleton src="/dashboard-hero/review.png" /></section>;
}

function ResultPanel() {
  return <section data-skeleton-section="results" aria-hidden="true" className="xl:col-span-6"><Panel className="h-full min-h-[350px] p-4 sm:p-6"><div className="flex items-center justify-between gap-2"><Bar className="h-5 w-44 max-w-[65%]" /><Bar className="h-7 w-24 rounded-full" /></div><Bar className="mx-auto mt-5 size-52 max-w-full rounded-full" /><div className="mt-3 grid grid-cols-3 gap-2"><Bar className="h-14 rounded-xl"/><Bar className="h-14 rounded-xl"/><Bar className="h-14 rounded-xl"/></div></Panel></section>;
}

export function QuizCompletionSkeleton({ knownQuestionCount = 0 }: { knownQuestionCount?: number }) {
  const recentCount = Math.min(5, Math.max(0, Math.floor(knownQuestionCount)));
  return <div className="mx-auto w-full min-w-0 max-w-[1600px] space-y-3">
    <div className="flex min-h-11 items-center"><Bar className="size-11 sm:hidden" /><Bar className="hidden h-3 w-28 sm:block" /></div>
    <CompletionHero />
    <section data-skeleton-section="result-statistics" aria-hidden="true" className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4">{[0,1,2,3].map((item)=><LearnerStatCardSkeleton key={item}/>)}</section>
    <div className={finishGridClass}>
      <ResultPanel />
      <section data-skeleton-section="performance" aria-hidden="true" className="xl:col-span-6"><Panel className="h-full min-h-[350px] p-4 sm:p-6"><Bar className="h-5 w-56 max-w-full" /><div className="mt-3 flex gap-4"><Bar className="h-3 w-16"/><Bar className="h-3 w-16"/></div><div className="my-3 flex min-h-44 flex-col justify-evenly gap-3 border-b border-border">{[0, 1, 2].map((row) => <div key={row} className="flex items-center gap-3"><Bar className="h-3 w-16 shrink-0"/><Bar className="h-[22px] w-full rounded-md"/></div>)}</div><div className="mt-4 border-t border-border pt-4"><Bar className="h-4 w-36"/><div className="mt-3 grid gap-3 sm:grid-cols-2"><Bar className="h-16 rounded-xl"/><Bar className="h-16 rounded-xl"/></div></div></Panel></section>
    </div>
    <div className={finishGridClass}>
      <section data-skeleton-section="recent-questions" aria-hidden="true" className="xl:col-span-8"><Panel className="rounded-[18px] border-border p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><Bar className="h-5 w-44 max-w-[60%]" /><Bar className="h-4 w-28 shrink-0" /></div>{recentCount > 0 ? <div className="mt-5 divide-y divide-border rounded-xl border border-border px-3">{Array.from({ length: recentCount }, (_, row) => <div key={row} className="flex min-h-[52px] min-w-0 items-center gap-2 py-2.5"><Bar className="h-7 w-7 shrink-0 rounded-full" /><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3 w-4/5" /><Bar className="h-2.5 w-1/2" /></div><Bar className="h-6 w-[62px] shrink-0 rounded-full" /><Bar className="h-4 w-4 shrink-0 rounded-full" /></div>)}</div> : <UnknownCollectionPlaceholder className="mt-2" />}</Panel></section>
      <section data-skeleton-section="next-actions" aria-hidden="true" className="xl:col-span-4"><Panel className="rounded-[18px] border-border p-4 sm:p-5"><Bar className="h-5 w-36" /><div className="mt-3 space-y-2">{[0, 1, 2].map((row) => <div key={row} className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-3"><Bar className="h-10 w-10 shrink-0 rounded-full" /><div className="min-w-0 flex-1 space-y-2"><Bar className="h-3 w-3/4" /><Bar className="h-2.5 w-full" /></div><Bar className="h-4 w-4 shrink-0 rounded-full" /></div>)}<Bar className="mx-auto h-4 w-28" /></div></Panel></section>
    </div>
  </div>;
}
