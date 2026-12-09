"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { useRouter } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { ListChecks, PenLine, ListOrdered, Shuffle, CheckCircle2, BookOpen, Layers3, FolderOpen, CalendarClock, ChevronDown } from "lucide-react";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";
import { Button, buttonClassNames } from "@/components/ui/button";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { hasEligibleReview } from "@/lib/quiz/completion-reporting";
import { ReviewFrame } from "./review-frame";
import { filterGrid, libraryGrid, modeGrid, reviewSetupCard, reviewFocus, reviewHeading, scopeGrid, setupBand, setupSummaryFooter, setupSummaryGeometry, setupSummaryGrid } from "./review-layout";
import { MASTERY_STREAK } from "@/lib/quiz/config";
import { LibrarySelect } from "./library-select";
import { SetupChoice } from "./setup-choice";
import { resolveReviewScope } from "./review-setup-state";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";
import {
  QUIZ_MODES,
  QUIZ_TYPE_DESCRIPTIONS,
  QUIZ_TYPE_LABELS,
  type QuizMode,
  type ReviewScope,
  type SetupSubject,
  type TypeProgress,
} from "@/lib/quiz/types";

type Props = {
  firstName: string;
  subjects: SetupSubject[];
  allEligible: Record<QuizMode, number>;
  allDueEligible: Record<QuizMode, number>;
  allDueCardCount: number;
  totalCards: number;
  allProgress: number;
  allTypeMastery: TypeProgress;
  initialSubjectId: string | null;
  initialTopicId: string | null;
  initialReviewFilter?: "all" | "due";
  loadFailed: boolean;
};

const quizModeIcons = { "multiple-choice": ListChecks, identification: PenLine, "true-false": CheckCircle2, random: Shuffle };

export function TypeIcon({ type, className = "h-6 w-6" }: { type: QuizMode | import("@/lib/quiz/types").QuizType; className?: string }) {
  const Icon = type === "enumeration-multiple-choice" ? ListChecks : type === "enumeration-identification" ? ListOrdered : quizModeIcons[type];
  return <Icon className={className} aria-hidden="true" />;
}

/** Completion pills for every mode that applies to at least one card. */
export function MasteryPills({ progress, size = "sm", className = "flex flex-wrap gap-1", showUnavailable = false, showLabels = false, labelOrientation = "stacked", variant = "default" }: { progress: TypeProgress; size?: "sm" | "md"; className?: string; showUnavailable?: boolean; showLabels?: boolean; labelOrientation?: "stacked" | "horizontal"; variant?: "default" | "editorial" }) {
  const dims = size === "md" ? "size-9 text-sm" : "size-7 text-[11px]";
  const editorial = variant === "editorial";
  return (
    <span className={editorial ? setupSummaryGeometry.indicators : className} role={editorial ? "list" : undefined} aria-label={editorial ? "Mastery by quiz mode" : "Question type completion"}>
      {QUIZ_MODES.filter((mode) => (!editorial && showUnavailable) || (progress?.[mode]?.total ?? 0) > 0).map((mode) => {
        // Newly created subjects may not have saved progress for every quiz mode yet.
        const { done, total } = progress?.[mode] ?? { done: 0, total: 0 };
        if (editorial) {
          const complete = total > 0 && done === total;
          return <span key={mode} role="listitem" className={setupSummaryGeometry.indicator}>
            <span className={`${setupSummaryGeometry.indicatorIcon} ${complete ? "bg-secondary-surface text-primary" : "bg-background text-muted"}`}>
              <TypeIcon type={mode} className="size-4" />
            </span>
            <span className={setupSummaryGeometry.indicatorCopy}>
              <span className="text-sm leading-5 font-medium text-foreground">{QUIZ_TYPE_LABELS[mode]}</span>
              <span className="text-xs leading-4 text-muted tabular-nums">{done}/{total} complete{!complete && <span className="sr-only">, requirements incomplete</span>}</span>
            </span>
          </span>;
        }
        const complete = done === total;
        return showLabels ? (
          <span key={mode} title={`${QUIZ_TYPE_LABELS[mode]}: ${done}/${total} cards complete`} aria-label={`${QUIZ_TYPE_LABELS[mode]} ${complete ? "complete" : "not complete"}: ${done}/${total}`} className={`flex min-w-0 ${labelOrientation === "horizontal" ? "flex-row items-center gap-2" : "flex-col items-center gap-1 text-center"}`}>
            <span className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full border font-bold ${complete ? "border-border bg-secondary-surface text-primary" : "border-border bg-border text-muted"}`}>
              <TypeIcon type={mode} className="size-4" />
            </span>
            <span className={`min-w-0 break-words text-muted ${labelOrientation === "horizontal" ? "text-[11px] leading-4" : "max-w-full text-[10px] leading-3"}`}>{QUIZ_TYPE_LABELS[mode]}</span>
          </span>
        ) : (
          <span key={mode} title={`${QUIZ_TYPE_LABELS[mode]}: ${done}/${total} cards complete`} aria-label={`${QUIZ_TYPE_LABELS[mode]} ${complete ? "complete" : "not complete"}: ${done}/${total}`} className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full border font-bold ${complete ? "border-border bg-secondary-surface text-primary" : "border-border bg-border text-muted"}`}>
            <TypeIcon type={mode} className="size-4" />
          </span>
        );
      })}
    </span>
  );
}

function unavailableReason(type: QuizMode) {
  if (type === "multiple-choice") return "Multiple Choice needs flashcards with short answers, plus at least one other flashcard with a different answer to build the options.";
  if (type === "identification") return "Identification needs flashcards with a question and a short answer (120 characters or fewer).";
  if (type === "random") return "Mixed / Random needs at least one usable flashcard.";
  return "True or False needs flashcards with a question and a short answer (120 characters or fewer).";
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return <div className={setupSummaryGeometry.field}>
    <dt className="text-xs leading-4 text-muted">{label}</dt>
    <dd className={setupSummaryGeometry.fieldValue}>{value}</dd>
  </div>;
}

export function ReviewSetup({ firstName, subjects, allEligible, allDueEligible, allDueCardCount, totalCards, allProgress, allTypeMastery, initialSubjectId, initialTopicId, initialReviewFilter = "all", loadFailed }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [scope, setScope] = useState<ReviewScope>(initialTopicId ? "topic" : initialSubjectId ? "subject" : "all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "due">(initialReviewFilter);
  const [subjectId, setSubjectId] = useState<string>(initialSubjectId ?? "");
  const [topicId, setTopicId] = useState<string>(initialTopicId ?? "");
  const [type, setType] = useState<QuizMode | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    if (loadFailed) {
      toast({ kind: "error", title: "Review options couldn’t load", message: "Check your connection, then try again." });
    } else if (subjects.length === 0) {
      toast({ kind: "info", title: "No subjects yet", message: "Create a subject and add flashcards before starting a quiz." });
    } else if (totalCards === 0) {
      toast({ kind: "info", title: "No flashcards yet", message: "Add flashcards to your subjects before starting a quiz." });
    }
  }, [loadFailed, subjects.length, totalCards, toast]);

  const { subject: selectedSubject, topic: selectedTopic, material } = resolveReviewScope(subjects, scope, subjectId, topicId);
  const scopeCounts = scope === "all" ? allEligible : material?.eligible ?? null;
  const dueScopeCounts = scope === "all" ? allDueEligible : material?.dueEligible ?? null;
  const dueCardsInScope = scope === "all" ? allDueCardCount : material?.dueCardCount ?? null;
  const cardsInScope = scope === "all" ? totalCards : material?.flashcardCount ?? null;
  const counts = reviewFilter === "due" ? dueScopeCounts : scopeCounts;
  const available = type ? counts?.[type] ?? null : null;
  const hasRequiredScope = scope === "all" || Boolean(material);
  const canStart = hasEligibleReview(hasRequiredScope, available, starting);
  const scopeName = scope === "all" ? "All Subjects and Topics" : scope === "subject" ? "Specific Subject" : "Specific Topic";
  const scopeMastery = scope === "all" ? allProgress : material?.masteryProgress;
  const scopeTypeMastery = scope === "all" ? allTypeMastery : material?.typeMastery;
  const hasModeMastery = QUIZ_MODES.some(mode => (scopeTypeMastery?.[mode]?.total ?? 0) > 0);
  const hasScopeMastery = scope === "all" ? hasModeMastery : (material?.totalRequirements ?? 0) > 0;

  function selectSubject(id: string) {
    setSubjectId(id);
    if (!resolveReviewScope(subjects, scope, id, topicId).topic) setTopicId("");
    setError("");
  }

  async function start() {
    if (!canStart || !type || pending.current) return;
    pending.current = true;
    setStarting(true);
    setError("");
    try {
      const response = await fetch("/api/quiz/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope, ...(scope !== "all" ? { subjectId } : {}), ...(scope === "topic" ? { topicId } : {}), type, reviewFilter }) });
      const data = (await response.json().catch(() => ({}))) as { sessionId?: string; error?: string };
      if (!response.ok || !data.sessionId) {
        const message = data.error || "We couldn’t start your quiz. Please try again.";
        setError(message);
        toast({ kind: "error", title: "Couldn’t start quiz", message });
        pending.current = false;
        setStarting(false);
        return;
      }
      toast({ kind: "success", title: "Review Ready", message: "Your review session is starting." });
      router.push(`/review/quiz/${data.sessionId}`);
    } catch {
      const message = "You seem to be offline. Check your connection and try again.";
      setError(message);
      toast({ kind: "error", title: "Connection hiccup", message });
      pending.current = false;
      setStarting(false);
    }
  }


  const hero = <AbiiPageHero variant="review-setup" headingId="setup-hero-title" eyebrow={<p>{firstName && firstName !== "there" ? `Ready, ${firstName}?` : "Ready?"}</p>}
    title={<h1 className="abii-hero-heading">Let’s <span className="abii-hero-emphasis">review!</span></h1>}
    description={<p>Choose your flashcards and preferred review mode.</p>} mascotSrc="/dashboard-hero/review.png" mascotAlt="" priority animateEntrance={false} />;
  const navigation = <LearnerNavigation items={[{ label: "Review", href: "/review" }, { label: "New quiz" }]} back={{ label: "Review", href: "/review" }} />;
  const filterName = reviewFilter === "due" ? "Due Review" : "All available cards";
  const modeName = type ? QUIZ_TYPE_LABELS[type] : "Choose a quiz mode";
  const guidance = !hasRequiredScope ? "Complete your scope selection to continue."
    : reviewFilter === "due" && dueCardsInScope === 0 ? "No cards are currently due in this scope. Try All available cards."
    : !type ? "Choose a quiz mode to see eligible questions."
    : available === null ? "Eligibility for this configuration is unavailable."
    : available === 0 ? unavailableReason(type)
    : (reviewFilter === "due" ? dueCardsInScope : cardsInScope) !== available ? "Only eligible flashcards are included for this quiz mode."
    : "Eligible flashcards are included in random order.";

  return <ReviewFrame hero={hero} navigation={navigation} skeleton={<PageLoadingSkeleton variant="quiz-setup" setupScope={scope} reviewUnavailable={loadFailed || !subjects.length || !totalCards} />}>
    {loadFailed ? <section role="alert" className={reviewSetupCard}>
      <h2 className={reviewHeading}>Your review options couldn’t load.</h2>
      <Button onClick={() => router.refresh()} className="mt-4 min-h-12!">Try again</Button>
    </section> : !subjects.length || !totalCards ? <section className={`${reviewSetupCard} text-center`}>
      <Image src="/mascot/empty.png" alt="" width={112} height={112} className="mx-auto object-contain" />
      <h2 className={reviewHeading}>{!subjects.length ? "Create a subject to start reviewing." : "Add flashcards to start reviewing."}</h2>
      <p className="mt-2 text-sm text-muted">Quizzes are built from your own flashcards.</p>
      <Link href="/subjects" className={buttonClassNames({ className: "mt-4 min-h-12!" })}>Go to My Subjects</Link>
    </section> : <>
      <div className={setupBand}>
        <ScrollReveal preset="card" revealOnFocus className="min-w-0 @[54rem]:col-span-5">
          <section className={`${reviewSetupCard} h-full`}>
            <fieldset className="min-w-0">
              <legend className={reviewHeading}>Review Filter</legend>
              <div className={`mt-3 ${filterGrid}`}>
                {([
                  ["all", "All available cards", "Practice any eligible cards in your scope.", cardsInScope, Layers3],
                  ["due", "Due Review", "Practice cards ready now.", dueCardsInScope, CalendarClock],
                ] as const).map(([value, title, description, count, Icon]) => (
                  <SetupChoice key={value} name="reviewFilter" value={value} selected={value === reviewFilter} layout="filter"
                    icon={Icon} title={title} description={description} count={count ?? undefined}
                    onSelect={() => { setReviewFilter(value); setError(""); }} />
                ))}
              </div>
            </fieldset>
          </section>
        </ScrollReveal>
        <ScrollReveal preset="card" revealOnFocus className="min-w-0 @[54rem]:col-span-7">
          <section className={`@container/scope ${reviewSetupCard} h-full`}>
            <fieldset className="min-w-0">
              <legend className={reviewHeading}>Review Scope</legend>
              <div className={`mt-3 ${scopeGrid}`}>
                {([["all", "All Subjects and Topics", Layers3], ["subject", "Specific Subject", BookOpen], ["topic", "Specific Topic", FolderOpen]] as const).map(([value, title, Icon]) => (
                  <SetupChoice key={value} name="reviewScope" value={value} selected={value === scope} layout="scope"
                    icon={Icon} title={title} onSelect={() => { setScope(value); setError(""); }} />
                ))}
              </div>
            </fieldset>
            {scope !== "all" && <div className={`mt-4 ${libraryGrid}`}>
              <LibrarySelect label="Subject" icon={BookOpen} value={subjectId} options={subjects} onSelect={selectSubject} placeholder="Choose a subject…" />
              {scope === "topic" && <LibrarySelect label="Topic" icon={FolderOpen} value={topicId}
                options={selectedSubject?.topics ?? []} disabled={!selectedSubject?.topics.length}
                placeholder={!selectedSubject ? "Choose a subject first" : selectedSubject.topics.length ? "Choose a topic…" : "No topics available"}
                onSelect={id => { setTopicId(id); setError(""); }} />}
            </div>}
            <p className="mt-3 break-words text-xs leading-5 text-muted">
              {hasRequiredScope && cardsInScope !== null ? <>{cardsInScope} flashcards{dueCardsInScope !== null && ` · ${dueCardsInScope} currently due`}</> : "Choose the material you want to review."}
            </p>
            {scope === "topic" && selectedSubject?.topics.length === 0 && <Link href={`/subjects/${selectedSubject.id}`} className={buttonClassNames({ variant: "ghost" })}>Create a topic</Link>}
          </section>
        </ScrollReveal>
      </div>
      <ScrollReveal preset="card" revealOnFocus><section className={reviewSetupCard}>
        <fieldset className="min-w-0">
          <legend className={reviewHeading}>Quiz Mode</legend>
          <div className={`mt-3 ${modeGrid}`}>
            {QUIZ_MODES.map((mode, index) => {
              const count = counts?.[mode] ?? null;
              return <StaggerItem key={mode} index={index} revealOnFocus preserveShownOnReconfigure>
                <SetupChoice name="quizMode" value={mode} selected={mode === type} disabled={count === 0}
                  icon={quizModeIcons[mode]} layout="mode" title={QUIZ_TYPE_LABELS[mode]}
                  description={count === 0 ? unavailableReason(mode) : QUIZ_TYPE_DESCRIPTIONS[mode]}
                  count={count === null ? "Select scope" : count === 0 ? "0 eligible · Unavailable" : `${count} eligible`}
                  onSelect={() => { setType(mode); setError(""); }} />
              </StaggerItem>;
            })}
          </div>
        </fieldset>
        <details className="group mt-4 border-t border-border pt-1">
          <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-semibold [&::-webkit-details-marker]:hidden ${reviewFocus}`}>
            How quiz mastery works
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted motion-safe:transition-transform motion-safe:group-open:rotate-180" />
          </summary>
          <p className="max-w-[65ch] pb-2 text-sm leading-6 text-muted">Answer a card correctly {MASTERY_STREAK} times in a row to complete a quiz mode. A wrong answer resets the streak for that mode. A card is mastered once it meets the requirement in every applicable mode, including Mixed / Random.</p>
        </details>
      </section></ScrollReveal>
      <ScrollReveal preset="card" revealOnFocus><section className={setupSummaryGeometry.card} aria-labelledby="quiz-summary-title">
        <h2 id="quiz-summary-title" className={reviewHeading}>Quiz Summary</h2>
        <div className={setupSummaryGrid}>
          <div aria-live="polite" aria-atomic="true" className={setupSummaryGeometry.eligiblePanel}>
            <div className={setupSummaryGeometry.eligibleMeasure}>
              <p className="text-sm leading-5 font-medium text-muted">Eligible questions</p>
              <p className={`${setupSummaryGeometry.eligibleCount} font-semibold tracking-tight tabular-nums text-foreground [overflow-wrap:anywhere]`}>{available ?? "—"}</p>
            </div>
            <p className={setupSummaryGeometry.eligibleMode}>{modeName}</p>
          </div>
          <div className={setupSummaryGeometry.details}>
            <dl className={setupSummaryGeometry.metadata}>
              <SummaryField label="Review filter" value={filterName} />
              <SummaryField label="Review scope" value={scopeName} />
              {scope !== "all" && <SummaryField label="Subject" value={selectedSubject?.name ?? "Choose a subject"} />}
              {scope === "topic" && <SummaryField label="Topic" value={selectedTopic?.name ?? "Choose a topic"} />}
            </dl>
            <div className={setupSummaryGeometry.mastery}>
              {hasScopeMastery && scopeMastery !== undefined ? <>
                <MasteryProgressBar variant="review-summary" label="Scope Mastery" ariaLabel={`${material?.name ?? scopeName} mastery progress`} progress={scopeMastery} />
                <p className="text-sm leading-5 text-muted">Progress is based on completed learning requirements for this scope.</p>
                {scopeTypeMastery && hasModeMastery && <MasteryPills progress={scopeTypeMastery} variant="editorial" />}
              </> : <div className="grid gap-1.5"><h3 className="text-base font-semibold text-foreground">Scope Mastery</h3><p className="text-sm leading-5 text-muted">{hasRequiredScope ? "No mastery requirements apply to this scope yet." : "Mastery appears when the scope is selected."}</p></div>}
            </div>
          </div>
        </div>
        <div className={setupSummaryFooter}>
          <div className="min-w-0 flex-1 text-sm leading-5 text-muted [overflow-wrap:anywhere]">
            <p aria-live="polite">{guidance}</p>
            {error && <p role="alert" className="mt-1 text-error-text">{error}</p>}
          </div>
          <Button onClick={start} size="lg" disabled={!canStart} aria-busy={starting} className={`${setupSummaryGeometry.action} motion-safe:transition-[box-shadow,scale,background-color] motion-safe:enabled:active:scale-[.98] enabled:hover:shadow-[0_4px_10px_rgba(111,58,79,.10)] motion-reduce:transition-none`}>{starting ? "Preparing Your Review…" : error ? "Retry Start Review" : "Start Review"}</Button>
        </div>
      </section></ScrollReveal>
    </>}
  </ReviewFrame>;
}
