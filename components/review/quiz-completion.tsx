"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, ChartNoAxesColumnIncreasing, Check, ChevronDown, CircleCheck, CircleX, RotateCcw } from "lucide-react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { Button, buttonClassNames } from "@/components/ui/button";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors as chart } from "@/components/charts/learner-chart-colors";
import { buildCompletionPerformance } from "@/components/charts/learning-activity-options";
import { learnerChartTooltip } from "@/components/charts/learner-chart-tooltip";
import { QUIZ_TYPE_LABELS, type PublicSession } from "@/lib/quiz/types";
import { attemptReport, filterAttempts, type Attempt, type ReportingCategory, type ResultFilter } from "@/lib/quiz/completion-reporting";
import { questionReviewAnswers } from "@/lib/quiz/option-display";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";
import type { EChartsOption } from "echarts";
import { QuizCompletionConfetti } from "./quiz-completion-confetti";
import { ReviewFrame } from "./review-frame";
import { attemptRow, completionScore, performanceGrid, reviewAction, reviewAttemptList, reviewCard, reviewSpacing, reviewFocus, reviewHeading } from "./review-layout";

function AnswerDetails({ attempt }: { attempt: Attempt }) {
  const { result, question } = attempt;
  const explanation = result.gradedExplanation;
  const { submitted, correct, statement } = questionReviewAnswers(question, result);
  return <div className={`${reviewSpacing.stack} pb-4 pt-2 text-sm leading-6`}>
    <div className={`grid min-w-0 ${reviewSpacing.groups} @[35rem]:grid-cols-2`}>
      <div className={`min-w-0 rounded-xl bg-background ${reviewSpacing.panel}`}>
        <h3 className="font-semibold">Your answer</h3>
        {Array.isArray(submitted) ? <p className="mt-2 [overflow-wrap:anywhere]">
          {submitted.map((answer, index) => <span key={index}>
            {answer}{result.itemCorrect?.[index] !== undefined && <span className={result.itemCorrect[index] ? "ml-2 text-xs text-success-text" : "ml-2 text-xs text-error-text"}>{result.itemCorrect[index] ? "Correct" : "Incorrect"}</span>}
            {index < submitted.length - 1 && ", "}
          </span>)}
        </p> : <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{submitted}</p>}
      </div>
      <div className={`min-w-0 rounded-xl bg-secondary-surface ${reviewSpacing.panel}`}>
        <h3 className="font-semibold">Correct answer</h3>
        <p className={`mt-2 [overflow-wrap:anywhere] ${result.correctItems?.length ? "" : "whitespace-pre-wrap"}`}>{correct}</p>
      </div>
    </div>
    {result.missingItems?.length ? <p className="text-error-text [overflow-wrap:anywhere]"><strong>Missing or not matched:</strong> {result.missingItems.join(", ")}</p> : null}
    {statement && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]"><strong>Statement:</strong> {statement}</p>}
    {result.explanation && <p className="text-muted [overflow-wrap:anywhere]">{result.explanation}</p>}
    {explanation && <div className="space-y-2 border-t border-border pt-4">
      <h3 className="font-semibold">Explanation</h3>
      <p className="whitespace-pre-wrap leading-7 text-muted [overflow-wrap:anywhere]">{explanation}</p>
    </div>}
  </div>;
}

const filters = [["all", "All"], ["correct", "Correct"], ["incorrect", "Incorrect"]] as const;

function QuestionReview({ attempts, category, clearCategory }: { attempts: Attempt[]; category: ReportingCategory | null; clearCategory: () => void }) {
  const [filter, setFilter] = useState<ResultFilter>("all");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const list = useRef<HTMLDivElement>(null);
  const filterButtons = useRef<Partial<Record<ResultFilter, HTMLButtonElement | null>>>({});
  const filtered = useMemo(() => filterAttempts(attempts, category, filter), [attempts, category, filter]);

  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
    const visible = new Set(filtered.attempts.map(({ question }) => question.index));
    setExpanded(previous => {
      const remaining = [...previous].filter(id => visible.has(id));
      return remaining.length === previous.size ? previous : new Set(remaining);
    });
  }, [filtered]);

  function clear(resetResult: boolean) {
    filterButtons.current[resetResult ? "all" : filter]?.focus({ preventScroll: true });
    if (resetResult) setFilter("all");
    clearCategory();
  }

  return <section className={reviewCard} aria-labelledby="question-review-title">
    <h2 id="question-review-title" className={reviewHeading}>Question Review</h2>
    <div role="group" aria-label="Filter question results" className={`${reviewSpacing.heading} mb-4 flex flex-wrap items-center ${reviewSpacing.buttons}`}>
      {filters.map(([value, label]) => <button key={value} ref={element => { filterButtons.current[value] = element; }} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
        className={`min-h-11 rounded-xl px-3 text-xs font-semibold ${reviewFocus} ${filter === value ? "bg-secondary-surface text-foreground" : "bg-background text-muted hover:bg-surface-hover"}`}>
        {label} <span className="tabular-nums">{filtered.counts[value]}</span>
      </button>)}
      {category && <button type="button" onClick={() => clear(false)} className={`min-h-11 rounded-xl px-2 text-left text-xs text-muted underline ${reviewFocus}`}>Clear {QUIZ_TYPE_LABELS[category]} filter</button>}
    </div>
    {filtered.attempts.length ? <div ref={list} className={`${reviewAttemptList} ${reviewFocus} rounded-lg focus-visible:ring-inset`} tabIndex={0} role="region" aria-label="Saved answer attempts">
      <ol className="divide-y divide-border">
        {filtered.attempts.map(attempt => {
          const index = attempt.question.index;
          const open = expanded.has(index);
          return <li key={index} value={attempt.number}>
            <button type="button" aria-expanded={open} aria-controls={open ? `attempt-answer-${index}` : undefined}
              className={`${attemptRow} ${reviewFocus} hover:bg-surface-hover focus-visible:ring-inset`}
              onClick={() => setExpanded(current => {
                const next = new Set(current);
                if (next.has(index)) next.delete(index); else next.add(index);
                return next;
              })}>
              <span className="shrink-0 text-xs tabular-nums text-muted">#{attempt.number}</span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><span className="block text-sm font-medium">{attempt.question.prompt}</span><span className="mt-1 block text-xs text-muted">{QUIZ_TYPE_LABELS[attempt.category]}</span></span>
              <span className={`shrink-0 text-xs font-medium ${attempt.result.correct ? "text-success-text" : "text-error-text"}`}>{attempt.result.correct ? "Correct" : "Incorrect"}</span>
              <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted motion-safe:transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div id={`attempt-answer-${index}`}><AnswerDetails attempt={attempt} /></div>}
          </li>;
        })}
      </ol>
    </div> : <div className="rounded-xl bg-background p-4 text-sm text-muted">
      {attempts.length ? <>No attempts match these filters. <Button variant="ghost" onClick={() => clear(true)}>Clear filters</Button></> : "No saved attempts are available."}
    </div>}
    <p aria-live="polite" className={`${reviewSpacing.heading} ${reviewSpacing.insetTop} border-t border-border text-xs text-muted`}>{filtered.attempts.length} of {filtered.counts.all} applicable attempts shown</p>
  </section>;
}

function AttemptCard({ label, value, success }: { label: string; value: number; success?: boolean }) {
  const Icon = success ? CircleCheck : CircleX;
  const tone = success ? "bg-success-bg text-success-text" : "bg-error-bg text-error-text";
  return <div className={`${completionScore.attemptCard} ${tone}`}>
    <dt className={completionScore.attemptLabel}><Icon aria-hidden="true" className="size-5 shrink-0" /><span>{label}</span></dt>
    <dd className={completionScore.attemptCount}>{value}</dd>
  </div>;
}

function PerformanceTile({ row, selected, toggle }: { row: ReturnType<typeof attemptReport>["performance"][number]; selected: boolean; toggle: () => void }) {
  const label = QUIZ_TYPE_LABELS[row.category];
  const accuracy = row.total ? Math.round(100 * row.correct / row.total) : null;
  const option = useMemo<EChartsOption>(() => ({
    ...buildCompletionPerformance([{ label, count: row.total, correct: row.correct }]),
    grid: { left: 0, right: 0, top: 0, bottom: 0 },
    xAxis: { type: "value", min: 0, max: 100, show: false },
    yAxis: { type: "category", data: [label], show: false },
  }), [label, row.total, row.correct]);
  return <article className={`relative h-full min-w-0 rounded-2xl ${reviewSpacing.panel} ${reviewAction} ${selected ? "bg-secondary-surface" : "bg-background hover:bg-surface-hover"}`}>
    <button type="button" onClick={toggle} aria-label={`Filter question review by ${label}: ${accuracy === null ? "Not attempted" : `${accuracy}% accuracy, ${row.total} attempts, ${row.correct} correct`}`} aria-pressed={selected}
      className={`absolute inset-0 rounded-2xl ${reviewFocus}`} />
    <div className="pointer-events-none flex items-start justify-between gap-2"><h3 className="font-semibold">{label}</h3>{selected && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}</div>
    <p className="pointer-events-none mt-2 text-2xl font-semibold tabular-nums">{accuracy === null ? "—" : `${accuracy}%`}</p>
    <p className="pointer-events-none text-xs text-muted">{accuracy === null ? "Not attempted" : `${row.total} ${row.total === 1 ? "attempt" : "attempts"}`}</p>
    {accuracy !== null ? <LearnerEChart option={option} label={`${row.correct} correct and ${row.total - row.correct} incorrect attempts`}
      onDataClick={toggle} className="relative mt-4 h-7" animateUpdates={false} /> : <div aria-hidden="true" className="pointer-events-none mt-4 h-7 content-center"><div className="h-2 rounded-full bg-border" /></div>}
    <p className="pointer-events-none mt-2 flex flex-wrap justify-between gap-1 text-xs text-muted"><span>{row.correct} correct</span><span>{row.total - row.correct} incorrect</span></p>
  </article>;
}

export function QuizCompletion({ session, firstName, onAgain, againBusy, againError, celebrate = false }: {
  session: PublicSession; firstName: string; onAgain: () => void; againBusy: boolean; againError: string; celebrate?: boolean;
}) {
  const [category, setCategory] = useState<ReportingCategory | null>(null);
  const { attempts, performance } = useMemo(() => attemptReport(session.questions, session.results), [session.questions, session.results]);
  const summary = session.summary;
  const total = summary ? summary.correct + summary.incorrect : 0;
  const accuracy = summary && total ? Math.round(100 * summary.correct / total) : null;
  const date = session.completedAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.completedAt)) : null;
  const donut = useMemo<EChartsOption>(() => ({
    color: [chart.primary, chart.secondary],
    tooltip: { ...learnerChartTooltip, trigger: "item", formatter: "{b}: {c} ({d}%)" },
    series: [{ type: "pie", radius: ["65%", "83%"], label: { show: false }, data: [{ name: "Correct", value: summary?.correct ?? 0 }, { name: "Incorrect", value: summary?.incorrect ?? 0 }] }],
    graphic: [{ type: "text", left: "center", top: "38%", style: { text: `${accuracy}%`, fill: chart.foreground, fontSize: 28, fontWeight: 600 } },
      { type: "text", left: "center", top: "56%", style: { text: "Accuracy", fill: chart.muted, fontSize: 12 } }],
  }), [accuracy, summary]);

  const hero = <AbiiPageHero variant="completion" headingId="completion-hero-title" eyebrow={<p>{firstName?.trim() && firstName !== "there" ? `Great effort, ${firstName}!` : "Great effort!"}</p>}
    title={<h1 className="abii-hero-heading">Another step forward. <span className="abii-hero-emphasis">You did it!</span></h1>} description={<p>Every review brings you closer to mastery.</p>}
    mascotSrc="/dashboard-hero/review.png" mascotAlt="" priority animateEntrance={false} />;

  return <ReviewFrame hero={hero} navigation={<LearnerNavigation items={[{ label: "Back to Review", href: "/review" }]} back={{ label: "Review", href: "/review" }} single />}
    skeleton={<PageLoadingSkeleton variant="finish" knownQuestionCount={attempts.length} reviewUnavailable={session.status !== "completed" || !summary} />}>
    {session.status !== "completed" || !summary ? <section role="alert" className={reviewCard}>
      <h2 className={reviewHeading}>Your saved results are not ready yet</h2>
      <div className={`${reviewSpacing.heading} flex flex-wrap ${reviewSpacing.buttons}`}><Button className={reviewSpacing.primary} onClick={() => location.reload()}>Reload saved results</Button><Link href="/review" className={buttonClassNames({ variant: "outline" })}>Back to Review</Link></div>
    </section> : <>
      <QuizCompletionConfetti active={celebrate} />
      <ScrollReveal preset="card" revealOnFocus>
        <section className={completionScore.card} aria-labelledby="score-title">
          <header className={completionScore.header}><h2 id="score-title" className={reviewHeading}>Your Quiz Results</h2>
            {date && <time suppressHydrationWarning dateTime={session.completedAt ?? undefined} className="text-xs text-muted">{date}</time>}
          </header>
          <div className={`${reviewSpacing.heading} ${completionScore.grid}`}>
            <div className={completionScore.accuracy}>{accuracy !== null ? <LearnerEChart option={donut} className={completionScore.donut} label={`${accuracy}% accuracy across ${total} attempts`} />
              : <p className="py-6 text-sm text-muted">Accuracy unavailable</p>}<p className="text-xs text-muted">{total} total answer {total === 1 ? "attempt" : "attempts"}</p></div>
            <div className="min-w-0">
              <p className={completionScore.mastery}>{summary.mastered}/{summary.cards} {summary.cards === 1 ? "flashcard" : "flashcards"} mastered.</p>
              <dl className={`${reviewSpacing.heading} ${completionScore.attempts}`}>
                <AttemptCard label="Correct attempts" value={summary.correct} success />
                <AttemptCard label="Incorrect attempts" value={summary.incorrect} />
              </dl>
            </div>
          </div>
          <dl className={completionScore.metadata}>
            <div className="flex flex-wrap items-baseline gap-x-2"><dt>First try correct</dt><dd className="font-semibold tabular-nums text-foreground">{summary.firstTryCorrect}/{summary.cards}</dd></div>
            <div className="flex flex-wrap items-baseline gap-x-2"><dt>Relevant cards</dt><dd className="font-semibold tabular-nums text-foreground">{summary.cards}</dd></div>
            <div className="flex flex-wrap items-baseline gap-x-2"><dt>Retry rounds</dt><dd className="font-semibold tabular-nums text-foreground">{Math.max(0, summary.rounds - 1)}</dd></div>
          </dl>
        </section>
      </ScrollReveal>
      <ScrollReveal preset="card" revealOnFocus><section className={reviewCard} aria-labelledby="performance-title">
        <h2 id="performance-title" className={reviewHeading}>Performance by Question Type</h2>
        <p className="mt-2 text-sm text-muted">Select a question type to filter your answer review.</p>
        <div className={`${reviewSpacing.heading} ${performanceGrid}`}>{performance.map((row, index) => <StaggerItem key={row.category} index={index} revealOnFocus preserveShownOnReconfigure>
          <PerformanceTile row={row} selected={category === row.category} toggle={() => setCategory(current => current === row.category ? null : row.category)} />
        </StaggerItem>)}</div>
      </section></ScrollReveal>
      <ScrollReveal preset="card" revealOnFocus><QuestionReview attempts={attempts} category={category} clearCategory={() => setCategory(null)} /></ScrollReveal>
      <ScrollReveal preset="card" revealOnFocus><section className={reviewCard} aria-labelledby="next-title">
        <div className="flex flex-col gap-3 @[35rem]:flex-row @[35rem]:items-center @[35rem]:justify-between">
          <div><h2 id="next-title" className={reviewHeading}>What’s Next?</h2><p className="mt-2 text-sm text-muted">Keep your learning momentum going.</p></div>
          <Button onClick={onAgain} disabled={againBusy} className={`${reviewAction} ${reviewSpacing.primary}`}><RotateCcw aria-hidden="true" className="size-4" />{againBusy ? "Starting…" : "Review Again"}</Button>
        </div>
        {againError && <p role="alert" className="mt-3 text-sm text-error-text">{againError}</p>}
        <div className={`${reviewSpacing.heading} ${reviewSpacing.insetTop} ${reviewSpacing.nextLinks}`}>
          {([{ href: "/progress", label: "View Progress", icon: ChartNoAxesColumnIncreasing }, { href: session.subjectId ? `/subjects/${session.subjectId}` : "/subjects", label: session.subjectId ? "Study This Subject" : "Browse Subjects", icon: BookOpen }, { href: "/review", label: "Back to Review", icon: ArrowLeft }]).map(({ href, label, icon: Icon }) =>
            <Link key={href} href={href} className={buttonClassNames({ variant: "outline", className: `justify-start! ${reviewAction}` })}><Icon aria-hidden="true" className="size-4 shrink-0" />{label}</Link>)}
        </div>
      </section></ScrollReveal>
    </>}
  </ReviewFrame>;
}
