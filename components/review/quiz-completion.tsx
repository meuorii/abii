"use client";

import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, Check, ChevronRight,
  Clock3, Layers3, List, Percent,
  RotateCcw, X, Zap,
} from "lucide-react";
import { type PublicQuestion, type PublicSession, type QuestionResult, type QuizType } from "@/lib/quiz/types";
import { QuizCompletionConfetti } from "@/components/review/quiz-completion-confetti";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors as chart } from "@/components/charts/learner-chart-colors";
import type { EChartsOption } from "echarts";
import { Button, buttonClassNames } from "@/components/ui/button";
import { LearnerStatCard } from "@/components/ui/learner-stat-card";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";

type Attempt = { question: PublicQuestion; result: QuestionResult; number: number };
const typeNames: Record<QuizType, string> = {
  "multiple-choice": "Multiple Choice", identification: "Identification", "true-false": "True or False",
  "enumeration-identification": "Enumeration — Identification", "enumeration-multiple-choice": "Enumeration — Multiple Choice",
};
const cardClass = "rounded-[18px] border border-border bg-surface shadow-[0_3px_14px_rgba(47,41,48,0.035)]";

function submittedAnswer(question: PublicQuestion, result: QuestionResult): string {
  if (result.userAnswer) return result.userAnswer;
  if (result.userAnswers) return result.userAnswers.join(", ");
  if (question.type === "multiple-choice" || question.type === "enumeration-multiple-choice") return question.options?.[result.selectedIndex ?? -1] ?? "Answer recorded";
  if (question.type === "true-false") return result.selectedTruth === undefined ? "Answer recorded" : result.selectedTruth ? "True" : "False";
  return "Answer recorded";
}

function QuestionDetails({ attempt }: { attempt: Attempt }) {
  const { question, result } = attempt;
  return <div className="mt-2 space-y-2 rounded-xl bg-background p-3 text-xs leading-5 text-muted">
    <p><span className="font-semibold text-foreground">Type:</span> {typeNames[question.type]} · Round {question.round}</p>
    <p><span className="font-semibold text-foreground">Your answer:</span> {submittedAnswer(question, result)}</p>
    <p><span className="font-semibold text-foreground">Correct answer:</span> {result.correctAnswer}</p>
    {result.explanation && <p>{result.explanation}</p>}
  </div>;
}

function AttemptsList({ attempts, heading, emptyText }: { attempts: Attempt[]; heading: string; emptyText: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return <div className="mt-3">
    <h3 className="mb-2 text-sm font-semibold text-foreground">{heading}</h3>
    {attempts.length === 0 ? <p className="rounded-xl bg-success-bg p-4 text-sm text-success-text">{emptyText}</p> :
      <ol className="divide-y divide-border rounded-xl border border-border px-3">
        {attempts.map((attempt) => <li key={attempt.question.index} className="py-2.5">
          <button type="button" aria-expanded={open === attempt.question.index} onClick={() => setOpen(open === attempt.question.index ? null : attempt.question.index)} className="flex min-h-11 w-full min-w-0 items-start gap-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover sm:items-center">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-surface text-xs font-semibold text-primary">{attempt.number}</span>
            <span className="min-w-0 flex-1 break-words whitespace-normal text-xs leading-5 text-muted">{attempt.question.prompt}</span>
            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${attempt.result.correct ? "bg-success-bg text-success" : "bg-error-bg text-error-text"}`}>
              {attempt.result.correct ? <Check className="h-3 w-3" aria-hidden="true" /> : <X className="h-3 w-3" aria-hidden="true" />}{attempt.result.correct ? "Correct" : "Incorrect"}
            </span><ChevronRight aria-hidden="true" className={`h-4 w-4 shrink-0 text-muted transition-transform ${open === attempt.question.index ? "rotate-90" : ""}`} />
          </button>
          {open === attempt.question.index && <QuestionDetails attempt={attempt} />}
        </li>)}
      </ol>}
  </div>;
}

export function QuizCompletion({ session, firstName, onAgain, againBusy, againError, celebrate = false }: {
  session: PublicSession; firstName: string; onAgain: () => void; againBusy: boolean; againError: string; celebrate?: boolean;
}) {
  const [filterType, setFilterType] = useState<QuizType | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [resultFilter, setResultFilter] = useState<"all" | "correct" | "incorrect">("all");
  const summary = session.summary;
  const completedSummary = summary ?? { total: 0, answered: 0, correct: 0, incorrect: 0, accuracy: 0, cards: 0, mastered: 0, firstTryCorrect: 0, rounds: 0 };
  const pct = summary ? Math.max(0, Math.min(100, summary.accuracy)) : 0;
  const totalAttempts = summary ? summary.correct + summary.incorrect : 0;
  const attempts = useMemo(() => session.questions.flatMap((question, order) => {
    const result = session.results[question.index];
    return result ? [{ question, result, number: order + 1 }] : [];
  }), [session.questions, session.results]);
  const perType = useMemo(() => (Object.keys(typeNames) as QuizType[]).flatMap((type) => {
    const group = attempts.filter((attempt) => attempt.question.type === type);
    return group.length ? [{ type, count: group.length, correct: group.filter((a) => a.result.correct).length }] : [];
  }), [attempts]);
  const filtered = useMemo(() => attempts.filter((attempt) => (!filterType || attempt.question.type === filterType) && (resultFilter === "all" || attempt.result.correct === (resultFilter === "correct"))), [attempts, filterType, resultFilter]);
  const completedDate = session.completedAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.completedAt)) : null;
  const resultOption = useMemo<EChartsOption>(() => ({
    color: [chart.primary, chart.secondary],
    tooltip: { trigger: "item", confine: true, formatter: "{b}: {c} ({d}%)" },
    legend: { bottom: 0, textStyle: { color: chart.muted, fontSize: 12 } },
    series: [{ type: "pie", radius: ["58%", "78%"], center: ["50%", "46%"], avoidLabelOverlap: true, label: { show: false }, data: [{ name: "Correct", value: summary?.correct ?? 0 }, { name: "Incorrect", value: summary?.incorrect ?? 0 }] }],
    graphic: [{ type: "text", left: "center", top: "35%", style: { text: `${pct}%`, fill: chart.foreground, fontSize: 30, fontWeight: 700, align: "center" } }, { type: "text", left: "center", top: "51%", style: { text: "accuracy", fill: chart.muted, fontSize: 12, align: "center" } }],
  }), [pct, summary?.correct, summary?.incorrect]);
  const performanceOption = useMemo<EChartsOption>(() => ({
    color: [chart.primary],
    tooltip: { trigger: "axis", confine: true, axisPointer: { type: "shadow" }, formatter: (params) => { const item = Array.isArray(params) ? params[0] : params; const row = perType.find((entry) => typeNames[entry.type] === String(item?.name)); return row ? `${typeNames[row.type]}<br/>${Math.round((row.correct / row.count) * 100)}% · ${row.correct}/${row.count} correct` : ""; } },
    grid: { left: 8, right: 48, top: 18, bottom: 14, containLabel: true },
    xAxis: { type: "value", max: 100, axisLabel: { color: chart.muted, formatter: "{value}%" }, splitLine: { lineStyle: { color: chart.grid } } },
    yAxis: { type: "category", data: perType.map((row) => typeNames[row.type]), axisLabel: { color: chart.foreground, width: 110, overflow: "break", lineHeight: 14 }, axisLine: { show: false }, axisTick: { show: false } },
    series: [{ type: "bar", barMaxWidth: 22, barCategoryGap: "45%", data: perType.map((row) => Math.round((row.correct / row.count) * 100)), itemStyle: { borderRadius: [0, 6, 6, 0] }, label: { show: true, position: "right", distance: 8, color: chart.foreground, fontSize: 11, formatter: "{c}%" } }],
  }), [perType]);
  if (session.status !== "completed" || !session.summary) {
    return <section role="alert" className="mx-auto mt-6 max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <h1 className="text-lg font-bold text-foreground">Your saved results are not ready yet</h1>
      <p className="mt-2 text-sm leading-6 text-muted">We couldn’t confirm that this quiz has completed. Reload the saved session or return to Review.</p>
      <div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => window.location.reload()}>Reload saved results</Button><Link href="/review" className={buttonClassNames({ variant: "outline" })}>Back to Review</Link></div>
    </section>;
  }
  return <div className="mx-auto w-full min-w-0 max-w-[1600px] space-y-3 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 lg:px-7 lg:pb-7">
    <LearnerNavigation items={[{ label: "Back to Review", href: "/review" }]} back={{ label: "Review", href: "/review" }} single />

    <AbiiPageHero
      variant="completion"
      headingId="completion-hero-title"
      eyebrow={<p>{firstName?.trim() && firstName !== "there" ? `Great effort, ${firstName}!` : "Great effort!"}</p>}
      title={<h1 className="abii-hero-heading">Another step forward. <span className="abii-hero-emphasis">You did it!</span></h1>}
      description={<p className="max-w-[440px]">Every review brings you closer to mastery.</p>}
      mascotSrc="/dashboard-hero/review.png"
      mascotAlt=""
      priority
    />

    <QuizCompletionConfetti active={celebrate} />

    <StaggerContainer as="section" aria-label="Quiz summary statistics" className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4">{[
      { label: "Accuracy", value: totalAttempts ? `${pct}%` : "—", description: "Overall saved result", icon: Percent },
      { label: "Correct attempts", value: completedSummary.correct, description: "Saved answer attempts", icon: Check, status: "success" as const },
      { label: "Incorrect attempts", value: completedSummary.incorrect, description: "Saved answer attempts", icon: X, status: "error" as const },
      { label: "Cards mastered", value: `${completedSummary.mastered}/${completedSummary.cards}`, description: "Unique flashcards", icon: Layers3 },
    ].map(({ label, value, description, icon, status }, index) => <StaggerItem key={label} index={index}><LearnerStatCard label={label} value={value} detail={description} icon={icon} status={status} /></StaggerItem>)}</StaggerContainer>

    <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-12 [&>*]:min-w-0">
      <ScrollReveal preset="card" className="xl:col-span-6"><section className={`${cardClass} p-4 sm:p-5`}>
        <header className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2.5 text-lg font-bold tracking-[-.025em] text-foreground"><ChartNoAxesColumnIncreasing className="h-5 w-5 text-primary" aria-hidden="true"/>Your Quiz Results</h2>{completedDate && <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-[10px] text-muted"><Clock3 className="h-3.5 w-3.5" aria-hidden="true"/><time dateTime={session.completedAt ?? undefined}>{completedDate}</time></span>}</header>
        <p className="sr-only">{completedSummary.correct} correct and {completedSummary.incorrect} incorrect of {totalAttempts} saved answer attempts; {totalAttempts ? `${pct}% accuracy.` : "accuracy unavailable."}</p>
        {totalAttempts > 0 ? <LearnerEChart option={resultOption} label={`Quiz results donut: ${completedSummary.correct} correct, ${completedSummary.incorrect} incorrect attempts, ${pct}% accuracy`} className="mt-2 h-64" /> : <div className="mt-2 flex h-64 items-center justify-center rounded-xl bg-background text-sm text-muted">No answer attempts were recorded.</div>}
        <p className="text-center text-xs text-muted">{totalAttempts} total answer {totalAttempts === 1 ? "attempt" : "attempts"}</p>
        <div className="mt-2 grid grid-cols-2 items-stretch gap-2 sm:grid-cols-3">{[{ label: "First try correct", value: `${completedSummary.firstTryCorrect}/${completedSummary.cards}`, icon: Check }, { label: "Relevant cards", value: completedSummary.cards, icon: Layers3 }, { label: "Retry rounds", value: Math.max(completedSummary.rounds - 1, 0), icon: RotateCcw }].map((item) => <LearnerStatCard key={item.label} size="compact" label={item.label} value={item.value} icon={item.icon} />)}</div>
        {againError && <p role="alert" className="mt-3 text-sm text-error-text">{againError}</p>}
      </section></ScrollReveal>

      <ScrollReveal preset="card" className="xl:col-span-6 xl:self-stretch"><section className={`${cardClass} flex flex-col p-4 sm:p-5`}>
        <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-[-.025em] text-foreground"><ChartNoAxesColumnIncreasing className="h-5 w-5 text-primary" aria-hidden="true"/>Performance by Question Type</h2>
        <p className="mt-1 text-xs text-muted">Compare your accuracy across question types.</p>
        {perType.length ? <LearnerEChart option={performanceOption} label={`Question type accuracy bars: ${perType.map(({type,count,correct}) => `${typeNames[type]} ${correct} of ${count}`).join("; ")}`} className={perType.length === 1 ? "mt-4 h-48" : "mt-4 h-60 xl:flex-1"} /> : <div className="mt-4 flex min-h-32 items-center justify-center rounded-xl bg-background text-sm text-muted">No question-type attempts were recorded.</div>}
        {perType.length > 0 && <div className="mt-4 border-t border-border pt-4"><h3 className="text-sm font-semibold text-foreground">Filter question review</h3><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{perType.map(({ type, count, correct }, index) => <button type="button" key={type} onClick={() => setFilterType(filterType === type ? null : type)} aria-pressed={filterType === type} className={`flex min-h-11 min-w-0 items-center justify-between gap-2 rounded-xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover ${perType.length % 2 === 1 && index === perType.length - 1 ? "sm:col-span-2" : ""} ${filterType === type ? "border-primary bg-secondary-surface text-primary" : "border-border text-foreground hover:bg-background"}`}><span className="min-w-0"><span className="block break-words text-xs font-semibold">{typeNames[type]}</span><span className="mt-1 block text-xs text-muted">{correct}/{count} correct</span></span><ChevronRight className="size-5 shrink-0" aria-hidden="true" /></button>)}</div></div>}
      </section></ScrollReveal>
      <ScrollReveal preset="card" className="xl:col-span-8"><section className={`${cardClass} p-4 sm:p-5`}>
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2 className="flex min-w-0 items-center gap-2.5 text-base font-bold tracking-[-.025em] text-foreground sm:text-lg"><List className="h-5 w-5 shrink-0 text-primary" aria-hidden="true"/>Question Review</h2><button type="button" onClick={() => setShowAll((value) => !value)} className="inline-flex min-h-10 shrink-0 items-center gap-1 text-[11px] font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">{showAll ? "Show Recent" : "View All Questions"}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true"/></button></header>
        <div role="group" aria-label="Filter question results" className="mt-2 flex flex-wrap gap-2">{([ ["all", "All"], ["correct", "Correct"], ["incorrect", "Incorrect"] ] as const).map(([value,label])=><button key={value} type="button" aria-pressed={resultFilter===value} onClick={()=>setResultFilter(value)} className={`min-h-9 rounded-full border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover ${resultFilter===value ? "border-primary bg-secondary-surface text-primary" : "border-border text-muted hover:bg-background"}`}>{label}</button>)}{filterType && <button type="button" onClick={()=>setFilterType(null)} className="min-h-9 rounded-full px-3 text-xs font-semibold text-primary underline underline-offset-2">Clear {typeNames[filterType]} filter</button>}</div>
        <AttemptsList attempts={(showAll ? [...filtered].reverse() : [...filtered].slice(-5).reverse())} heading="" emptyText="No answered questions match these filters." />
      </section></ScrollReveal>

      <ScrollReveal preset="card" className="xl:col-span-4"><section className={`${cardClass} p-4 sm:p-5`}>
        <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-[-.025em] text-foreground"><Zap className="h-5 w-5 fill-primary text-primary" aria-hidden="true"/>What’s Next?</h2>
        <p className="mt-1 text-xs text-muted">Keep your learning momentum going.</p>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl bg-secondary-surface p-4"><p className="mb-3 text-sm font-semibold text-foreground">Ready for another round?</p><Button onClick={onAgain} disabled={againBusy} className="min-h-11 w-full"><RotateCcw className="h-4 w-4" aria-hidden="true"/>{againBusy ? "Starting…" : "Review Again"}</Button></div>
          {[{ href: "/progress", label: "View Progress", description: "Track your learning and mastery.", icon: ChartNoAxesColumnIncreasing }, { href: session.subjectId ? `/subjects/${session.subjectId}` : "/subjects", label: session.subjectId ? "Study This Subject" : "Browse Subjects", description: "Explore topics and flashcards.", icon: BookOpen }, { href: "/review", label: "Back to Review", description: "Return to your review workspace.", icon: ArrowLeft }].map(({ href, label, description, icon: Icon }) => <Link key={label} href={href} className="flex min-h-11 items-center gap-3 rounded-xl border border-border p-3 text-foreground transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Icon className="size-5 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs leading-5 text-muted">{description}</span></span><ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" /></Link>)}
        </div>
      </section></ScrollReveal>
    </div>
  </div>;
}
