import Link from "next/link";
import { BookOpen, CalendarDays, Clock3, Flame, CircleCheck } from "lucide-react";
import type { TypeProgress } from "@/lib/quiz/types";
import { MasteryPills } from "@/components/review/review-setup";
import { ActiveSessions } from "@/components/review/active-sessions";
import type { ActiveQuizSummary } from "@/lib/quiz/types";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors as chart } from "@/components/charts/learner-chart-colors";
import { buttonClassNames } from "@/components/ui/button";
import { DueReviewQueue, type DueReviewQueueCard } from "@/components/review/due-review-queue";
import type { EChartsOption } from "echarts";

export type ReviewSubjectItem = {
  id: string;
  name: string;
  flashcardCount: number;
  progress: number;
  lastReviewedAt: number;
  mastered: number;
  typeMastery: TypeProgress;
};
export type ReviewTopicItem = { id: string; subjectId: string; subjectName: string; name: string; flashcardCount: number; mastered: number; progress: number };

type Props = {
  subjects: ReviewSubjectItem[];
  topics: ReviewTopicItem[];
  totalCards: number;
  totalMastered: number;
  dueCount: number;
  reviewedUniqueCount: number;
  reviewedTodayUnique: number;
  reviewAttemptsToday: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  activeSessions: ActiveQuizSummary[];
  dueReviewQueue: DueReviewQueueCard[];
  scheduleIssueCount: number;
  loadFailed?: boolean;
};

const panel = "min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5";
const sectionTitle = "text-base font-bold tracking-tight text-foreground sm:text-lg";

function ProgressBar({ value, label }: { value: number; label: string }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return <div className="flex min-w-0 items-center gap-3"><div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-secondary-surface" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safeValue}><div className="h-full rounded-full bg-primary" style={{ width: `${safeValue}%` }} /></div><span className="w-9 shrink-0 text-right text-xs font-semibold text-muted tabular-nums">{safeValue}%</span></div>;
}

function SummaryCard({ title, value, detail, icon: Icon }: { title: string; value: string | number; detail: string; icon: typeof CalendarDays }) {
  return <article className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5"><div className="grid min-h-[116px] grid-cols-[minmax(0,1fr)_auto] grid-rows-[40px_32px_1fr] gap-x-3"><p className="self-start text-xs font-medium leading-5 text-muted sm:text-sm">{title}</p><Icon className="row-span-2 h-5 w-5 self-start text-primary" aria-hidden="true"/><p className="self-center text-2xl font-bold leading-8 tracking-tight text-foreground tabular-nums">{value}</p><p className="col-span-2 self-end text-xs leading-4 text-muted">{detail}</p></div></article>;
}

function subjectSymbol(name: string) {
  const normalized = name.toLowerCase();
  if (/math|algebra|calculus|statistics/.test(normalized)) return "▦";
  if (/science|biology|chemistry|physics/.test(normalized)) return "⚗";
  if (/english|language|literature/.test(normalized)) return "▤";
  if (/history|social/.test(normalized)) return "❀";
  if (/filipino|literacy/.test(normalized)) return "◈";
  return "▤";
}

export function ReviewOverview({ subjects, topics, totalCards, totalMastered, dueCount, reviewedUniqueCount, reviewedTodayUnique, reviewAttemptsToday, correctCount, wrongCount, streak, activeSessions, dueReviewQueue, scheduleIssueCount, loadFailed = false }: Props) {
  const totalResults = correctCount + wrongCount;
  const accuracy = totalResults ? Math.round((correctCount / totalResults) * 100) : null;
  const masteryPercent = totalCards ? Math.round((totalMastered / totalCards) * 100) : null;
  const masteredOption: EChartsOption = {
    color: [chart.primary, chart.remaining],
    tooltip: { trigger: "item", confine: true, formatter: "{b}: {c} ({d}%)" },
    legend: { bottom: 0, textStyle: { color: chart.muted, fontSize: 11 } },
    series: [{ type: "pie", radius: ["56%", "76%"], center: ["50%", "44%"], label: { show: false }, data: [{ name: "Mastered", value: totalMastered }, { name: "Remaining", value: Math.max(0, totalCards - totalMastered) }] }],
    graphic: [{ type: "text", left: "center", top: "35%", style: { text: `${masteryPercent ?? 0}%`, fill: chart.foreground, fontSize: 25, fontWeight: 700, align: "center" } }, { type: "text", left: "center", top: "52%", style: { text: "mastered", fill: chart.muted, fontSize: 11, align: "center" } }],
  };

  return <div className="space-y-4 sm:space-y-5">
    <section aria-label="Review statistics" className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
      <SummaryCard title="Cards Due Today" value={loadFailed ? "—" : dueCount} detail={loadFailed ? "Review data unavailable" : `${totalCards} total cards`} icon={CalendarDays} />
      <SummaryCard title="Answer Attempts Today" value={loadFailed ? "—" : reviewAttemptsToday} detail="Answers submitted in review sessions" icon={Clock3} />
      <SummaryCard title="Reviewed Today" value={loadFailed ? "—" : reviewedTodayUnique} detail="Unique cards reviewed today" icon={CircleCheck} />
      <SummaryCard title="Study Streak" value={loadFailed ? "—" : `${streak} ${streak === 1 ? "day" : "days"}`} detail={streak ? "Keep your momentum going!" : "Your next study day starts a streak."} icon={Flame} />
    </section>

    <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 xl:grid-cols-12 xl:gap-4">
      <ScrollReveal className="order-1 min-w-0 xl:order-none xl:col-span-8 xl:col-start-1 xl:row-start-1"><section aria-labelledby="today-practice-title" className={`${panel} flex h-full flex-col`}>
        <h2 id="today-practice-title" className={sectionTitle}>Today&apos;s Practice</h2>
        {loadFailed ? <div role="alert" className="mt-4 flex flex-1 flex-col justify-center rounded-xl bg-background p-4"><p className="font-semibold text-foreground">Your practice data couldn’t load.</p><p className="mt-1 text-sm leading-6 text-muted">Please check your connection and try again. Your study data hasn’t been changed.</p><Link href="/review" className="mt-3 inline-flex min-h-10 w-fit items-center rounded-full border border-border px-4 text-sm font-semibold text-primary hover:bg-surface-hover">Try again</Link></div>
          : totalCards === 0 ? <div className="mt-4 flex flex-1 flex-col justify-center rounded-xl bg-background p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-foreground">Add a flashcard to begin.</p><p className="mt-1 text-sm text-muted">Build your study library, or configure a custom review.</p></div><Link href="/subjects" className={buttonClassNames({ variant: "primary", size: "sm", className: "mt-3 w-fit rounded-full sm:mt-0" })}>Go to My Subjects</Link></div>
          : <><div className="mt-4 flex flex-1 flex-col justify-center rounded-xl bg-background p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-3xl font-bold text-foreground tabular-nums">{dueCount} <span className="text-base font-semibold">{dueCount === 1 ? "card" : "cards"} due</span></p><p className="mt-1 text-sm text-muted">{dueCount ? "Strengthen recall with cards ready for review." : "You have no cards due right now. Choose a custom review whenever you like."}</p></div><CalendarDays className="mt-3 h-7 w-7 shrink-0 text-primary sm:mt-0" aria-hidden="true" /></div><div className="mt-4 flex flex-wrap gap-2"><Link href="/review/setup?reviewFilter=due" aria-disabled={dueCount === 0} tabIndex={dueCount === 0 ? -1 : undefined} className={buttonClassNames({ variant: "primary", size: "sm", className: `rounded-full ${dueCount === 0 ? "pointer-events-none opacity-50" : ""}` })}>Start Due Review</Link><Link href="/review/setup" className={buttonClassNames({ variant: "outline", size: "sm", className: "rounded-full" })}>Custom Review</Link></div></>}
      </section></ScrollReveal>

      <ScrollReveal className="order-3 min-w-0 sm:col-span-2 xl:order-none xl:col-span-4 xl:col-start-9 xl:row-start-1"><section aria-labelledby="review-progress-title" className={`${panel} flex h-full flex-col`}>
        <div className="flex items-start justify-between gap-2"><div><h2 id="review-progress-title" className={sectionTitle}>Review Progress</h2><p className="mt-1 text-xs text-muted">Fully mastered flashcards</p></div><Link href="/progress" className="shrink-0 text-sm font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">View Progress</Link></div>
        {loadFailed ? <div role="status" className="mt-4 flex flex-1 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">Progress data is unavailable.</div> : totalCards > 0 ? <><LearnerEChart option={masteredOption} label={`${totalMastered} of ${totalCards} flashcards fully mastered (${masteryPercent} percent)`} className="mt-1 h-48"/><div className="mt-auto space-y-2 text-center text-xs text-muted"><p>{totalMastered} / {totalCards} cards mastered · {reviewedUniqueCount} unique cards reviewed</p><p>{accuracy === null ? "Answer accuracy unavailable (no attempts yet)." : `${accuracy}% answer accuracy across ${totalResults} attempts.`}</p></div></> : <div className="mt-4 flex flex-1 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">Mastery progress appears when you add flashcards.</div>}
      </section></ScrollReveal>

      <ScrollReveal className="order-4 min-w-0 sm:col-span-2 xl:order-none xl:col-span-12 xl:col-start-1 xl:row-start-2"><DueReviewQueue cards={dueReviewQueue} totalCards={totalCards} scheduleIssueCount={scheduleIssueCount} loadFailed={loadFailed} /></ScrollReveal>

      <ScrollReveal className="order-5 min-w-0 sm:col-span-2 xl:order-none xl:col-span-12 xl:col-start-1 xl:row-start-3"><ActiveSessions sessions={activeSessions} loadFailed={loadFailed}/></ScrollReveal>

      <ScrollReveal className="order-6 min-w-0 xl:order-none xl:col-span-6 xl:col-start-1 xl:row-start-4"><section aria-labelledby="recent-subjects-title" className={`${panel} h-full`}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h2 id="recent-subjects-title" className={sectionTitle}>Recent Subjects</h2><p className="mt-1 text-xs text-muted">Track mastery and continue reviewing.</p></div><Link href="/subjects" className="text-sm font-semibold text-primary hover:text-primary-hover">View all →</Link></div>
        {loadFailed ? <p role="status" className="flex min-h-28 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">Subject data is unavailable.</p> : subjects.length ? <ul className="divide-y divide-border">{subjects.map((subject) => <li key={subject.id}><Link href={`/review/setup?subjectId=${encodeURIComponent(subject.id)}`} className="flex min-h-[76px] min-w-0 items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary-surface text-lg text-primary" aria-hidden="true">{subjectSymbol(subject.name)}</span><span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-foreground">{subject.name}</span><span className="mt-1 block text-xs text-muted">{subject.flashcardCount} cards · {subject.mastered}/{subject.flashcardCount} mastered</span><span className="mt-1 block"><MasteryPills progress={subject.typeMastery}/></span></span><span className="shrink-0 text-xs font-semibold text-primary">Review →</span></Link></li>)}</ul> : <div className="flex min-h-28 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">No subjects yet. Create one to begin.</div>}
      </section></ScrollReveal>

      <ScrollReveal className="order-7 min-w-0 xl:order-none xl:col-span-6 xl:col-start-7 xl:row-start-4"><section aria-labelledby="review-topics-title" className={`${panel} h-full`}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h2 id="review-topics-title" className={sectionTitle}>Review by Topic</h2><p className="mt-1 text-xs text-muted">Choose a topic to open the same Review Setup.</p></div><Link href="/review/setup" className="text-sm font-semibold text-primary hover:text-primary-hover">All subjects →</Link></div>
        {loadFailed ? <p role="status" className="flex min-h-28 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">Topic data is unavailable.</p> : topics.length ? <ul className="divide-y divide-border">{topics.map((topic) => <li key={topic.id}><Link href={`/review/setup?subjectId=${encodeURIComponent(topic.subjectId)}&topicId=${encodeURIComponent(topic.id)}`} className="flex min-h-[76px] min-w-0 items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary-surface text-primary"><BookOpen className="h-5 w-5" aria-hidden="true"/></span><span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-foreground">{topic.name}</span><span className="mt-1 block text-xs text-muted">{topic.subjectName} · {topic.flashcardCount} cards · {topic.mastered}/{topic.flashcardCount} mastered</span><span className="mt-1 block"><ProgressBar value={topic.progress} label={`${topic.name} mastery progress`} /></span></span><span className="shrink-0 text-xs font-semibold text-primary">Review →</span></Link></li>)}</ul> : <div className="flex min-h-28 items-center justify-center rounded-xl bg-background p-4 text-sm text-muted">No topics yet. Create one in a subject to review by topic.</div>}
      </section></ScrollReveal>
    </div>
  </div>;
}
