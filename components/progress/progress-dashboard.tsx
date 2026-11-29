"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronDown, CircleHelp, Flame, Layers3, Target } from "lucide-react";
import type { EChartsOption } from "echarts";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors } from "@/components/charts/learner-chart-colors";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";

type ActivityPoint = { date: string; label: string; sessions: number; cards: number };
type SubjectRow = { id: string; name: string; totalCards: number; reviewed: number; accuracy: number | null; progress: number; mastered: number; usable: number; completedRequirements: number; totalRequirements: number };
type TopicRow = { id: string; subjectId: string; subject: string; name: string; totalCards: number; mastered: number; usable: number; progress: number; completedRequirements: number; totalRequirements: number };
type ChallengingCard = { id: string; question: string; subject: string; wrong: number; total: number; wrongRate: number; subjectId: string };
type RecentSession = { id: string; subject: string; type: string; date: string; correct: number; answered: number; accuracy: number | null };
export type ProgressPayload = {
  summary: { totalReviews: number; accuracy: number | null; sessions: number; streak: number; masteredCards: number; totalCards: number; masteryProgress: number; completedRequirements: number; totalRequirements: number };
  activity: ActivityPoint[];
  subjects: SubjectRow[];
  topics: TopicRow[];
  challengingCards: ChallengingCard[];
  lowerAccuracySubjects: SubjectRow[];
  recentSessions: RecentSession[];
};

const formatNumber = (value: number) => new Intl.NumberFormat("en-US").format(value);
const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function Panel({ children, className = "", ...props }: React.ComponentProps<"section">) {
  return <section {...props} className={`flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5 ${className}`}>{children}</section>;
}

function SectionHeading({ title, subtitle, action, id }: { title: string; subtitle?: string; action?: React.ReactNode; id?: string }) {
  return <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 id={id} className="text-base font-bold text-foreground sm:text-lg">{title}</h2>{subtitle && <p className="mt-1 text-xs leading-5 text-muted sm:text-sm">{subtitle}</p>}</div>{action}</div>;
}

function SummaryCard({ label, value, detail, icon: Icon, className = "" }: { label: string; value: string; detail: string; icon: typeof Target; className?: string }) {
  return <article className={`flex min-h-[126px] min-w-0 flex-col rounded-2xl border border-border bg-surface p-3.5 sm:p-4 ${className}`}>
    <div className="flex min-h-8 min-w-0 items-center gap-2"><span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary-surface text-primary"><Icon aria-hidden="true" className="size-4" /></span><p className="min-w-0 break-words text-xs font-semibold leading-4 text-muted sm:text-sm">{label}</p></div>
    <p className="mt-3 break-words text-2xl font-bold leading-tight tabular-nums text-foreground sm:text-3xl">{value}</p>
    <p className="mt-auto pt-1.5 text-xs leading-4 text-muted">{detail}</p>
  </article>;
}

function StudyActivity({ points }: { points: ActivityPoint[] }) {
  const [range, setRange] = useState<7 | 30 | 90>(7);
  const data = points.slice(-range);
  const attempts = data.reduce((sum, item) => sum + item.cards, 0);
  const sessions = data.reduce((sum, item) => sum + item.sessions, 0);
  const option = useMemo<EChartsOption>(() => ({
    animationDuration: 180,
    color: [learnerChartColors.primary, learnerChartColors.emphasized],
    grid: { left: 36, right: 36, top: 34, bottom: range === 90 ? 48 : 32, containLabel: true },
    legend: { top: 0, left: "center", itemWidth: 10, itemHeight: 8, textStyle: { color: learnerChartColors.muted, fontSize: 10 } },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    xAxis: { type: "category", data: data.map((item) => item.label), axisTick: { show: false }, axisLine: { lineStyle: { color: learnerChartColors.grid } }, axisLabel: { color: learnerChartColors.muted, fontSize: 10, hideOverlap: true, interval: range === 7 ? 0 : range === 30 ? 4 : 14, rotate: range === 90 ? 35 : 0 } },
    yAxis: [
      { type: "value", name: "Attempts", minInterval: 1, splitLine: { lineStyle: { color: learnerChartColors.grid } }, axisLabel: { color: learnerChartColors.muted, fontSize: 10 } },
      { type: "value", name: "Sessions", minInterval: 1, splitLine: { show: false }, axisLabel: { color: learnerChartColors.muted, fontSize: 10 } },
    ],
    series: [
      { name: "Answer attempts", type: "bar", yAxisIndex: 0, data: data.map((item) => item.cards), barMaxWidth: 18, itemStyle: { color: learnerChartColors.primary, borderRadius: [4, 4, 0, 0] } },
      { name: "Completed sessions", type: "line", yAxisIndex: 1, data: data.map((item) => item.sessions), symbol: "circle", symbolSize: 6, lineStyle: { color: learnerChartColors.emphasized, width: 2 }, itemStyle: { color: learnerChartColors.emphasized } },
    ],
  }), [data, range]);

  return <Panel aria-labelledby="study-activity-heading">
    <SectionHeading id="study-activity-heading" title="Study Activity" subtitle="Recorded answer attempts and completed sessions." action={<div role="group" aria-label="Study activity period" className="flex shrink-0 rounded-full bg-background p-1">{([7, 30, 90] as const).map((days) => <button key={days} type="button" aria-pressed={range === days} onClick={() => setRange(days)} className={`min-h-8 rounded-full px-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover ${range === days ? "bg-primary text-primary-foreground" : "text-muted hover:bg-surface"}`}>{days} days</button>)}</div>} />
    <div className="min-w-0 flex-1">
      {data.length ? <LearnerEChart option={option} label={`Answer attempts and completed sessions for the last ${range} days`} className="h-64 sm:h-72" /> : <div className="flex h-64 items-center justify-center rounded-xl bg-background px-4 text-center text-sm text-muted">No activity was recorded in this period.</div>}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-3" aria-live="polite">
      <div className="rounded-xl bg-background p-3"><p className="text-xs text-muted">Answer attempts · {range} days</p><p className="mt-1 text-xl font-bold tabular-nums text-foreground">{formatNumber(attempts)}</p></div>
      <div className="rounded-xl bg-background p-3"><p className="text-xs text-muted">Completed sessions · {range} days</p><p className="mt-1 text-xl font-bold tabular-nums text-foreground">{formatNumber(sessions)}</p></div>
    </div>
  </Panel>;
}

function OverallMastery({ summary }: { summary: ProgressPayload["summary"] }) {
  const hasRequirements = summary.totalRequirements > 0;
  const option = useMemo<EChartsOption>(() => ({
    animationDuration: 180,
    color: [learnerChartColors.primary, learnerChartColors.remaining],
    tooltip: { trigger: "item", formatter: "{b}: {c}" },
    series: [{ name: "Mastery requirements", type: "pie", radius: ["66%", "84%"], center: ["50%", "50%"], avoidLabelOverlap: true, label: { show: false }, itemStyle: { borderColor: "#FFFFFF", borderWidth: 3 }, data: [{ name: "Completed requirements", value: summary.completedRequirements }, { name: "Remaining requirements", value: Math.max(0, summary.totalRequirements - summary.completedRequirements) }] }],
    graphic: hasRequirements ? [{ type: "text", left: "center", top: "middle", style: { text: `${summary.masteryProgress}%`, fill: learnerChartColors.foreground, font: "700 28px Onest, sans-serif", textAlign: "center", textVerticalAlign: "middle" } }] : [],
  }), [hasRequirements, summary.completedRequirements, summary.masteryProgress, summary.totalRequirements]);

  return <Panel aria-labelledby="overall-mastery-heading">
    <SectionHeading id="overall-mastery-heading" title="Overall Mastery" subtitle="Requirement-based learning progress." />
    {hasRequirements ? <>
      <LearnerEChart option={option} label={`Overall mastery ${summary.masteryProgress} percent; ${summary.completedRequirements} of ${summary.totalRequirements} requirements complete`} className="h-52" />
      <div className="mt-auto grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-background p-3"><p className="text-xs text-muted">Requirements</p><p className="mt-1 font-bold tabular-nums text-foreground">{summary.completedRequirements}/{summary.totalRequirements}</p></div>
        <div className="rounded-xl bg-background p-3"><p className="text-xs text-muted">Fully mastered</p><p className="mt-1 font-bold tabular-nums text-foreground">{summary.masteredCards}/{summary.totalCards} cards</p></div>
      </div>
    </> : <div className="my-auto flex min-h-52 flex-col items-center justify-center rounded-xl bg-background px-4 text-center"><CircleHelp aria-hidden="true" className="size-6 text-muted"/><p className="mt-2 text-sm font-semibold text-foreground">No mastery requirements yet</p><p className="mt-1 max-w-xs text-xs leading-5 text-muted">Add flashcards to a subject to start tracking requirement-based mastery.</p><p className="mt-3 text-xs text-muted">{summary.masteredCards}/{summary.totalCards} fully mastered cards</p></div>}
  </Panel>;
}

function SubjectPerformance({ subjects }: { subjects: SubjectRow[] }) {
  const comparable = subjects.filter((subject) => subject.accuracy !== null);
  const chartHeight = Math.max(260, comparable.length * 42 + 72);
  const option = useMemo<EChartsOption>(() => ({
    animationDuration: 180,
    color: [learnerChartColors.primary, learnerChartColors.secondary],
    grid: { left: 8, right: 16, top: 16, bottom: 28, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (value) => `${value}%` },
    legend: { top: 0, right: 8, textStyle: { color: learnerChartColors.muted, fontSize: 10 } },
    xAxis: { type: "value", min: 0, max: 100, interval: 25, axisLabel: { color: learnerChartColors.muted, formatter: "{value}%", fontSize: 10 }, splitLine: { lineStyle: { color: learnerChartColors.grid } } },
    yAxis: { type: "category", inverse: true, data: comparable.map((subject) => subject.name), axisTick: { show: false }, axisLine: { show: false }, axisLabel: { color: learnerChartColors.muted, width: 150, overflow: "truncate", fontSize: 11 } },
    series: [
      { name: "Accuracy", type: "bar", data: comparable.map((subject) => subject.accuracy), barMaxWidth: 14, itemStyle: { borderRadius: [0, 4, 4, 0] } },
      { name: "Mastery", type: "bar", data: comparable.map((subject) => subject.progress), barMaxWidth: 14, itemStyle: { borderRadius: [0, 4, 4, 0] } },
    ],
  }), [comparable]);

  return <Panel aria-labelledby="subject-performance-heading">
    <SectionHeading id="subject-performance-heading" title="Subject Performance" subtitle="Compare answer accuracy and requirement-based mastery." />
    {comparable.length ? <LearnerEChart option={option} label={`Subject accuracy and mastery comparison for ${comparable.length} subjects. Subject details follow.`} className="min-h-64" style={{ height: `${chartHeight}px` }} /> : <div className="flex min-h-64 items-center justify-center rounded-xl bg-background px-4 text-center text-sm text-muted">Subject accuracy will appear after enough answers are recorded.</div>}
    {subjects.length ? <div className="mt-4 min-w-0 overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[660px] text-left text-xs">
        <caption className="sr-only">Subject card counts, accuracy, and mastery requirements</caption>
        <thead><tr className="border-b border-border text-muted">{["Subject", "Cards", "Reviewed", "Accuracy", "Mastery", "Review"].map((heading) => <th key={heading} scope="col" className="px-2.5 py-2.5 font-semibold">{heading}</th>)}</tr></thead>
        <tbody>{subjects.map((subject) => <tr key={subject.id} className="border-b border-border last:border-0">
          <th scope="row" className="max-w-56 px-2.5 py-3 font-semibold text-foreground"><span className="block break-words">{subject.name}</span></th>
          <td className="px-2.5 py-3 tabular-nums text-muted">{subject.totalCards}</td>
          <td className="px-2.5 py-3 tabular-nums text-muted">{subject.reviewed}</td>
          <td className="px-2.5 py-3 tabular-nums text-foreground">{subject.accuracy === null ? "—" : `${subject.accuracy}%`}</td>
          <td className="px-2.5 py-3"><span className="block tabular-nums text-foreground">{subject.progress}%</span><span className="text-[10px] text-muted">{subject.completedRequirements}/{subject.totalRequirements} requirements · {subject.mastered}/{subject.totalCards} mastered</span></td>
          <td className="px-2.5 py-3"><Link href={`/subjects/${subject.id}`} className="font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Open</Link></td>
        </tr>)}</tbody>
      </table>
    </div> : <EmptyState title="No subjects yet" text="Create a subject and add flashcards to track your learning." href="/subjects" action="Go to My Subjects"/>}
  </Panel>;
}

function TopicMastery({ topics, subjects }: { topics: TopicRow[]; subjects: SubjectRow[] }) {
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const filteredTopics = topics.filter((topic) => subjectFilter === "all" || topic.subjectId === subjectFilter);
  const visibleTopics = showAll ? filteredTopics : filteredTopics.slice(0, 6);
  return <Panel aria-labelledby="topic-mastery-heading">
    <SectionHeading id="topic-mastery-heading" title="Topic Mastery" subtitle="Progress within each subject topic." action={subjects.length > 1 ? <label className="flex items-center gap-2 text-xs text-muted"><span className="sr-only">Filter topics by subject</span><select aria-label="Filter topics by subject" value={subjectFilter} onChange={(event) => { setSubjectFilter(event.target.value); setShowAll(false); }} className="min-h-9 max-w-44 rounded-lg border border-border bg-surface px-2 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-hover/20"><option value="all">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label> : undefined} />
    {filteredTopics.length ? <>
      <div className="space-y-1">{visibleTopics.map((topic) => <Link key={topic.id} href={`/subjects/${topic.subjectId}/topics/${topic.id}`} className="block rounded-xl px-3 py-3 transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">
        <div className="flex min-w-0 items-start justify-between gap-3"><span className="min-w-0"><span className="block break-words text-sm font-semibold text-foreground">{topic.name}</span><span className="mt-0.5 block break-words text-xs text-muted">{topic.subject} · {topic.completedRequirements}/{topic.totalRequirements} requirements · {topic.mastered}/{topic.totalCards} mastered</span></span><span className="shrink-0 text-sm font-bold tabular-nums text-foreground">{topic.progress}%</span></div>
        <MasteryProgressBar label="Mastery" ariaLabel={`${topic.subject}, ${topic.name} mastery progress`} progress={topic.progress} className="mt-2" />
      </Link>)}</div>
      {filteredTopics.length > 6 && <button type="button" onClick={() => setShowAll((current) => !current)} aria-expanded={showAll} className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">{showAll ? "Show fewer topics" : `Show all ${filteredTopics.length} topics`}<ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${showAll ? "rotate-180" : ""}`} /></button>}
    </> : <p className="my-auto rounded-xl bg-background p-4 text-sm leading-5 text-muted">{topics.length ? "No topics are available for this subject yet." : "Create topics in a subject to see topic progress here."}</p>}
  </Panel>;
}

function NeedsMorePractice({ cards, subjects }: { cards: ChallengingCard[]; subjects: SubjectRow[] }) {
  return <Panel aria-labelledby="needs-more-practice-heading">
    <SectionHeading id="needs-more-practice-heading" title="Needs More Practice" subtitle="Review the areas that have needed extra effort." />
    <div className="space-y-5">
      <section aria-labelledby="challenging-cards-heading"><div className="mb-2 flex items-center justify-between gap-2"><h3 id="challenging-cards-heading" className="text-sm font-semibold text-foreground">Challenging Flashcards</h3><Link href="/subjects" className="text-xs font-semibold text-primary hover:underline">View subjects</Link></div>
        {cards.length ? <ul className="divide-y divide-border">{cards.map((card) => <li key={card.id}>
          <Link href={`/subjects/${card.subjectId}`} className="flex min-w-0 items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary-surface text-primary"><Layers3 aria-hidden="true" className="size-4" /></span><span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-foreground">{card.question}</span><span className="mt-0.5 block text-xs text-muted">{card.subject}</span></span><span className="shrink-0 text-right text-xs font-semibold tabular-nums text-muted">{card.wrong}/{card.total}<span className="block">wrong · {card.wrongRate}%</span></span></Link>
        </li>)}</ul> : <p className="rounded-xl bg-background p-3 text-sm leading-5 text-muted">Keep reviewing. Cards with repeated incorrect answers will appear here.</p>}
      </section>
      <section aria-labelledby="subjects-revisit-heading" className="border-t border-border pt-4"><div className="mb-2 flex items-center justify-between gap-2"><h3 id="subjects-revisit-heading" className="text-sm font-semibold text-foreground">Subjects to Revisit</h3><Link href="/subjects" className="text-xs font-semibold text-primary hover:underline">View all</Link></div>
        {subjects.length ? <ul className="space-y-3">{subjects.map((subject) => <li key={subject.id}><Link href={`/subjects/${subject.id}`} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><span className="flex justify-between gap-3 text-xs"><span className="min-w-0 break-words font-medium text-foreground">{subject.name}</span><span className="shrink-0 font-semibold tabular-nums text-muted">{subject.accuracy}% accuracy</span></span><span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-secondary-surface"><span className="block h-full rounded-full bg-primary" style={{ width: `${subject.accuracy}%` }} /></span></Link></li>)}</ul> : <p className="text-sm leading-5 text-muted">More answer history is needed before comparing subject accuracy.</p>}
      </section>
    </div>
  </Panel>;
}

function RecentSessions({ sessions }: { sessions: RecentSession[] }) {
  return <Panel aria-labelledby="recent-sessions-heading">
    <SectionHeading id="recent-sessions-heading" title="Recent Study Sessions" subtitle="Your latest completed quizzes." action={<Link href="/review" className="text-xs font-semibold text-primary hover:underline">Review</Link>} />
    {sessions.length ? <ul className="divide-y divide-border">{sessions.map((session) => <li key={session.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
      <div className="min-w-0"><p className="break-words text-sm font-semibold text-foreground">{session.subject}</p><p className="mt-0.5 text-xs text-muted">{session.type} · {formatDate(session.date)}</p></div>
      <div className="text-right"><p className="text-sm font-semibold tabular-nums text-foreground">{session.correct}/{session.answered} correct</p><p className="mt-0.5 text-xs text-muted">{session.accuracy === null ? "Accuracy unavailable" : `${session.accuracy}% accuracy`}</p></div>
    </li>)}</ul> : <EmptyState title="No completed sessions yet" text="Finish a quiz and your study history will appear here." href="/review" action="Start a review"/>}
  </Panel>;
}

export function ProgressDashboard({ data, featuredBadges }: { data: ProgressPayload; featuredBadges: React.ReactNode }) {
  const summary = data.summary;
  return <div className="w-full min-w-0 space-y-4 sm:space-y-5">
    <section aria-label="Learning statistics" className="grid min-w-0 grid-cols-2 items-stretch gap-3 xl:grid-cols-5 xl:gap-4">
      <SummaryCard label="Answer Attempts" value={formatNumber(summary.totalReviews)} detail="Recorded responses" icon={Layers3} />
      <SummaryCard label="Overall Accuracy" value={summary.accuracy === null ? "—" : `${summary.accuracy}%`} detail={summary.accuracy === null ? "Complete a review to begin" : "Across answered questions"} icon={Target} />
      <SummaryCard label="Study Sessions" value={formatNumber(summary.sessions)} detail="Completed quizzes" icon={CalendarDays} />
      <SummaryCard label="Current Study Streak" value={`${summary.streak} ${summary.streak === 1 ? "day" : "days"}`} detail={summary.streak ? "Keep it up" : "Start a streak today"} icon={Flame} />
      <SummaryCard label="Mastered Flashcards" value={`${formatNumber(summary.masteredCards)}/${formatNumber(summary.totalCards)}`} detail="Fully mastered cards" icon={Check} className="col-span-2 xl:col-span-1" />
    </section>

    <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
      <div className="min-w-0 xl:col-span-8"><StudyActivity points={data.activity} /></div>
      <div className="min-w-0 xl:col-span-4"><OverallMastery summary={summary} /></div>
      <div className="min-w-0 xl:col-span-7"><SubjectPerformance subjects={data.subjects} /></div>
      <div className="min-w-0 xl:col-span-5"><TopicMastery topics={data.topics} subjects={data.subjects} /></div>
      <div className="min-w-0 xl:col-span-6"><NeedsMorePractice cards={data.challengingCards} subjects={data.lowerAccuracySubjects} /></div>
      <div className="min-w-0 xl:col-span-6"><RecentSessions sessions={data.recentSessions} /></div>
      <div className="min-w-0 xl:col-span-12">{featuredBadges}</div>
    </div>
  </div>;
}

function EmptyState({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return <div className="my-auto rounded-xl bg-background px-4 py-7 text-center"><p className="text-sm font-semibold text-foreground">{title}</p><p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted">{text}</p><Link href={href} className="mt-3 inline-flex min-h-9 items-center rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">{action}</Link></div>;
}
