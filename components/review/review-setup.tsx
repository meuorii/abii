"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { useRouter } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { ListChecks, PenLine, ListOrdered, Shuffle, CheckCircle2, BookOpen, Layers3, FolderOpen } from "lucide-react";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";
import { Button } from "@/components/ui/button";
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
  allDueEligible?: Record<QuizMode, number>;
  allDueCardCount?: number;
  totalCards: number;
  allProgress: number;
  allTypeMastery: TypeProgress;
  initialSubjectId: string | null;
  initialTopicId: string | null;
  initialReviewFilter?: "all" | "due";
  loadFailed: boolean;
};

export function TypeIcon({ type, className = "h-6 w-6" }: { type: QuizMode | import("@/lib/quiz/types").QuizType; className?: string }) {
  const Icon = type === "multiple-choice" || type === "enumeration-multiple-choice" ? ListChecks : type === "identification" ? PenLine : type === "enumeration-identification" ? ListOrdered : type === "random" ? Shuffle : CheckCircle2;
  return <Icon className={className} aria-hidden="true" />;
}

/** Completion pills for every mode that applies to at least one card. */
export function MasteryPills({ progress, size = "sm", className = "flex flex-wrap gap-1", showUnavailable = false, showLabels = false, labelOrientation = "stacked" }: { progress: TypeProgress; size?: "sm" | "md"; className?: string; showUnavailable?: boolean; showLabels?: boolean; labelOrientation?: "stacked" | "horizontal" }) {
  const dims = size === "md" ? "size-9 text-sm" : "size-7 text-[11px]";
  return (
    <span className={className} aria-label="Question type completion">
      {QUIZ_MODES.filter((mode) => showUnavailable || (progress?.[mode]?.total ?? 0) > 0).map((mode) => {
        // Newly created subjects may not have saved progress for every quiz mode yet.
        const { done, total } = progress?.[mode] ?? { done: 0, total: 0 };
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

export function ReviewSetup({ firstName, subjects, allEligible, allDueEligible = allEligible, allDueCardCount = 0, totalCards, allProgress, allTypeMastery, initialSubjectId, initialTopicId, initialReviewFilter = "all", loadFailed }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [scope, setScope] = useState<ReviewScope>(initialTopicId ? "topic" : initialSubjectId ? "subject" : "all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "due">(initialReviewFilter);
  const [subjectId, setSubjectId] = useState<string>(initialSubjectId ?? "");
  const [topicId, setTopicId] = useState<string>(initialTopicId ?? "");
  const [type, setType] = useState<QuizMode | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loadFailed) {
      toast({ kind: "error", title: "Review options couldn’t load", message: "Check your connection, then try again." });
    } else if (subjects.length === 0) {
      toast({ kind: "info", title: "No subjects yet", message: "Create a subject and add flashcards before starting a quiz." });
    } else if (totalCards === 0) {
      toast({ kind: "info", title: "No flashcards yet", message: "Add flashcards to your subjects before starting a quiz." });
    }
  }, [loadFailed, subjects.length, totalCards, toast]);

  const selectedSubject = subjects.find((s) => s.id === subjectId) ?? null;
  const selectedTopic = selectedSubject?.topics.find((item) => item.id === topicId) ?? null;
  const scopeCounts = scope === "all" ? allEligible : scope === "subject" ? selectedSubject?.eligible ?? null : selectedTopic?.eligible ?? null;
  const dueScopeCounts = scope === "all" ? allDueEligible : scope === "subject" ? selectedSubject?.dueEligible ?? null : selectedTopic?.dueEligible ?? null;
  const dueCardsInScope = scope === "all" ? allDueCardCount : scope === "subject" ? selectedSubject?.dueCardCount ?? null : selectedTopic?.dueCardCount ?? null;
  const cardsInScope = scope === "all" ? totalCards : scope === "subject" ? selectedSubject?.flashcardCount ?? null : selectedTopic?.flashcardCount ?? null;
  const counts = reviewFilter === "due" ? dueScopeCounts : scopeCounts;
  const available = counts && type ? counts[type] : null;
  const hasRequiredScope = scope === "all" || Boolean(selectedSubject && (scope === "subject" || selectedTopic));
  const canStart = Boolean(hasRequiredScope && type && available && available > 0 && !starting);
  const scopeLabel = scope === "all" ? "All Subjects and Topics" : scope === "subject" ? selectedSubject?.name : `${selectedSubject?.name ?? "Subject"} · ${selectedTopic?.name ?? "Topic"}`;
  const scopeMastery = scope === "all" ? allProgress : scope === "subject" ? selectedSubject?.masteryProgress : selectedTopic?.masteryProgress;
  const scopeTypeMastery = scope === "all" ? allTypeMastery : scope === "subject" ? selectedSubject?.typeMastery : undefined;

  async function start() {
    if (!canStart || !type) return;
    setStarting(true);
    setError("");
    try {
      const response = await fetch("/api/quiz/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope, ...(scope !== "all" ? { subjectId } : {}), ...(scope === "topic" ? { topicId } : {}), type, reviewFilter }) });
      const data = (await response.json().catch(() => ({}))) as { sessionId?: string; error?: string };
      if (!response.ok || !data.sessionId) {
        const message = data.error || "We couldn’t start your quiz. Please try again.";
        setError(message);
        toast({ kind: "error", title: "Couldn’t start quiz", message });
        setStarting(false);
        return;
      }
      toast({ kind: "success", title: "Review Ready", message: "Your review session is starting." });
      router.push(`/review/quiz/${data.sessionId}`);
    } catch {
      const message = "You seem to be offline. Check your connection and try again.";
      setError(message);
      toast({ kind: "error", title: "Connection hiccup", message });
      setStarting(false);
    }
  }

  const hero = (
    <AbiiPageHero
      variant="review-setup"
      headingId="setup-hero-title"
      eyebrow={<p>{firstName && firstName !== "there" ? `Ready, ${firstName}?` : "Ready?"}</p>}
      title={<h1 className="abii-hero-heading">Let’s <span className="abii-hero-emphasis">review!</span></h1>}
      description={<p className="max-w-sm">Choose your flashcards and preferred review mode.</p>}
      mascotSrc="/dashboard-hero/review.png"
      mascotAlt=""
      priority
    />
  );

  if (loadFailed) {
    return (
      <div className="space-y-5 p-4 sm:p-6 xl:p-7">
        {hero}
        <section role="alert" className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">Your review options couldn’t load.</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Please check your connection and try again. Your study data hasn’t been changed.</p>
          <Link href="/review/setup" className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">Try again</Link>
        </section>
      </div>
    );
  }

  if (subjects.length === 0 || totalCards === 0) {
    return (
      <div className="space-y-5 p-4 sm:p-6 xl:p-7">
        {hero}
        <section className="rounded-2xl border border-dashed border-border bg-background px-5 py-10 text-center">
          <div className="relative mx-auto h-28 w-28"><Image src="/mascot/empty.png" alt="Abii is ready when you are" fill sizes="112px" className="object-contain" /></div>
          <h2 className="mt-2 text-lg font-bold text-foreground">{subjects.length === 0 ? "Create a subject to start reviewing." : "Add flashcards to start reviewing."}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-muted">Quizzes are built from your own flashcards, so add some questions and answers first.</p>
          <Link href="/subjects" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">Go to My Subjects</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 pb-24 sm:p-6 xl:p-7">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm">
        <Link href="/review" className="rounded font-medium text-muted transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Review</Link>
        <span aria-hidden="true" className="text-muted">›</span>
        <span aria-current="page" className="font-semibold text-foreground">New quiz</span>
      </nav>
      {hero}

      <div className="grid min-w-0 gap-3 lg:grid-cols-12 lg:items-stretch lg:gap-4">
        <ScrollReveal className="min-w-0 lg:col-span-5">
          <section aria-labelledby="choose-review-filter" className="h-full rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <fieldset className="min-w-0"><legend className="sr-only">Choose a review filter</legend><h2 id="choose-review-filter" className="text-base font-bold tracking-tight text-foreground"><span className="mr-2 text-primary">01</span>Review Filter</h2><div className="mt-3 space-y-2">{([ ["all", "All available cards", "Practice any eligible cards in your scope."], ["due", "Due Review", "Practice cards due now or without a schedule."] ] as const).map(([value, label, description]) => <label key={value} className={`flex min-h-[76px] cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 ${reviewFilter === value ? "border-primary bg-secondary-surface" : "border-border hover:bg-background"}`}><input type="radio" name="reviewFilter" value={value} checked={reviewFilter === value} onChange={() => { setReviewFilter(value); setError(""); }} className="relative mt-0.5 h-4 w-4 shrink-0 appearance-none rounded-full border-2 border-border bg-surface before:absolute before:left-1/2 before:top-1/2 before:h-1.5 before:w-1.5 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-transparent before:content-[''] checked:border-primary checked:bg-secondary-surface checked:before:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"/><span className="min-w-0"><span className="block text-sm font-bold text-foreground">{label}</span><span className="mt-1 block text-xs leading-5 text-muted">{description}</span></span></label>)}</div></fieldset>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-background p-3 text-xs"><div><dt className="text-muted">Flashcards in scope</dt><dd className="mt-1 font-bold text-foreground tabular-nums">{cardsInScope ?? "Choose a scope"}</dd></div><div><dt className="text-muted">Cards currently due</dt><dd className="mt-1 font-bold text-foreground tabular-nums">{dueCardsInScope ?? "Choose a scope"}</dd></div></dl>
          </section>
        </ScrollReveal>

        <ScrollReveal className="min-w-0 lg:col-span-7">
          <section aria-labelledby="choose-scope" className="h-full rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h2 id="choose-scope" className="text-base font-bold tracking-tight text-foreground"><span className="mr-2 text-primary">02</span>Review Scope</h2>
            <div role="radiogroup" aria-labelledby="choose-scope" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{([ ["all", "All Subjects and Topics", Layers3], ["subject", "Specific Subject", BookOpen], ["topic", "Specific Topic", FolderOpen] ] as const).map(([value, label, Icon], index) => <StaggerItem key={value} index={index} className="h-full"><button type="button" role="radio" aria-checked={scope === value} onClick={() => { setScope(value); setError(""); }} className={`flex min-h-[76px] min-w-0 w-full items-center gap-2 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 ${scope === value ? "border-primary bg-secondary-surface text-foreground" : "border-border bg-surface text-foreground hover:bg-background"}`}><Icon className={`h-5 w-5 shrink-0 ${scope === value ? "text-primary" : "text-muted"}`} aria-hidden="true"/><span className="min-w-0 break-words text-xs font-semibold sm:text-sm">{label}</span></button></StaggerItem>)}</div>
            {scope !== "all" && <div className={`mt-4 grid min-w-0 gap-3 ${scope === "topic" ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
              <label className="block text-sm font-semibold text-foreground">Subject<select value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setTopicId(""); setError(""); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-normal text-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary-hover/15"><option value="">Choose a subject…</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
              {scope === "topic" && <label className="block text-sm font-semibold text-foreground">Topic<select value={topicId} onChange={(event) => { setTopicId(event.target.value); setError(""); }} disabled={!selectedSubject || selectedSubject.topics.length === 0} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-normal text-foreground disabled:bg-border focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary-hover/15"><option value="">{!selectedSubject ? "Choose a subject first" : selectedSubject.topics.length ? "Choose a topic…" : "This subject has no topics yet"}</option>{selectedSubject?.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name} · {topic.flashcardCount} cards</option>)}</select>{selectedSubject?.topics.length === 0 && <Link href={`/subjects/${selectedSubject.id}`} className="mt-2 inline-flex text-xs font-semibold text-primary underline underline-offset-2">Create a topic in this subject</Link>}</label>}
            </div>}
            <p className="mt-3 text-xs leading-5 text-muted">{scope === "all" ? `${totalCards} flashcards across ${subjects.length} subjects. Eligible questions can draw distractors from your full study library.` : scope === "subject" ? selectedSubject ? `${selectedSubject.flashcardCount} flashcards in ${selectedSubject.name}.` : "Choose a subject to continue." : selectedTopic ? `${selectedTopic.flashcardCount} flashcards in ${selectedTopic.name}.` : "Choose a subject and topic to continue."}</p>
          </section>
        </ScrollReveal>

        <ScrollReveal className="min-w-0 lg:col-span-8">
          <section aria-labelledby="choose-type" className="h-full rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h2 id="choose-type" className="text-base font-bold tracking-tight text-foreground"><span className="mr-2 text-primary">03</span>Quiz Mode</h2>
            <p className="mt-2 text-xs leading-5 text-muted">Each question type, including Mixed / Random, has its own 3-correct-answer streak. Complete every type that applies to a card, plus Random, to earn the <span className="font-semibold text-success-text">Mastered</span> indicator.</p>
            <div role="radiogroup" aria-labelledby="choose-type" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{QUIZ_MODES.map((mode, index) => {
              const selected = type === mode;
              const availableCount = counts ? counts[mode] : null;
              const unavailable = availableCount === 0;
              return <StaggerItem key={mode} index={index} className="h-full"><button type="button" role="radio" aria-checked={selected} aria-disabled={unavailable} onClick={() => { setType(mode); setError(""); if (hasRequiredScope && counts && counts[mode] === 0) toast({ kind: "error", title: "No eligible flashcards", message: `There are no cards ready for ${QUIZ_TYPE_LABELS[mode]} in ${scopeLabel ?? "this scope"}. Choose another quiz type or update your flashcards.` }); }} className={`flex min-h-[142px] min-w-0 w-full flex-col gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 ${selected ? "border-primary bg-secondary-surface" : "border-border bg-surface hover:bg-background"} ${unavailable ? "opacity-70" : ""}`}>
                <span className="flex w-full items-center justify-between gap-2"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${selected ? "bg-primary text-primary-foreground" : "bg-secondary-surface text-primary"}`}><TypeIcon type={mode} /></span><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${unavailable ? "bg-border text-muted" : "bg-background text-primary"}`}>{availableCount === null ? "Select scope" : `${availableCount} ${availableCount === 1 ? "question" : "questions"}`}</span></span>
                <span className="min-w-0"><span className="block break-words text-sm font-bold text-foreground">{QUIZ_TYPE_LABELS[mode]}</span><span className="mt-1 block text-xs leading-5 text-muted">{QUIZ_TYPE_DESCRIPTIONS[mode]}</span></span>
              </button></StaggerItem>;
            })}</div>
          </section>
        </ScrollReveal>

        <div className="min-w-0 lg:col-span-4"><div className="grid h-full content-start gap-3 lg:gap-4">
          <ScrollReveal className="order-1 lg:order-1"><section aria-labelledby="quiz-summary-title" aria-live="polite" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h2 id="quiz-summary-title" className="text-base font-bold tracking-tight text-foreground">Quiz Summary</h2>
            <dl className="mt-3 space-y-2 text-xs"><div className="flex justify-between gap-3"><dt className="text-muted">Eligible questions</dt><dd className="text-right font-bold text-foreground tabular-nums">{available ?? "—"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Review filter</dt><dd className="text-right font-semibold text-foreground">{reviewFilter === "due" ? "Due Review" : "All available cards"}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Scope type</dt><dd className="text-right font-semibold text-foreground">{scope === "all" ? "All subjects and topics" : scope === "subject" ? "Specific subject" : "Specific topic"}</dd></div>{selectedSubject && <div className="flex justify-between gap-3"><dt className="text-muted">Subject</dt><dd className="max-w-[65%] break-words text-right font-semibold text-foreground">{selectedSubject.name}</dd></div>}{selectedTopic && <div className="flex justify-between gap-3"><dt className="text-muted">Topic</dt><dd className="max-w-[65%] break-words text-right font-semibold text-foreground">{selectedTopic.name}</dd></div>}<div className="flex justify-between gap-3"><dt className="text-muted">Quiz mode</dt><dd className="max-w-[65%] break-words text-right font-semibold text-foreground">{type ? QUIZ_TYPE_LABELS[type] : "Choose a mode"}</dd></div></dl>
            {!hasRequiredScope ? <p className="mt-3 text-sm text-muted">{scope === "topic" && selectedSubject?.topics.length === 0 ? "This subject has no topics yet. Create one to review by topic." : `Choose ${scope === "topic" ? "a subject and topic" : "a subject"} to continue.`}</p> : !type ? <p className="mt-3 text-sm text-muted">Choose a quiz mode to see eligible questions.</p> : available && available > 0 ? <p className="mt-3 rounded-xl bg-background px-3 py-2 text-xs text-muted">Every eligible flashcard is included in random order.</p> : <p role="alert" className="mt-3 text-sm leading-6 text-error-text">{reviewFilter === "due" ? dueCardsInScope === 0 ? "No flashcards are currently due in this scope. Try All available cards or check back when the next review is due." : `${dueCardsInScope ?? 0} due card${dueCardsInScope === 1 ? " is" : "s are"}, but none can make a ${QUIZ_TYPE_LABELS[type]} question here.` : `No eligible flashcards for ${QUIZ_TYPE_LABELS[type]} in ${scopeLabel ?? "this scope"}. ${unavailableReason(type)}`} <Link href={selectedSubject ? `/subjects/${selectedSubject.id}` : "/subjects"} className="font-semibold underline underline-offset-2">{reviewFilter === "due" ? "Review your study library" : "Add or update flashcards"}</Link>.</p>}
            {error && <p role="alert" className="mt-2 text-sm text-error-text">{error}</p>}
            <Button type="button" onClick={start} disabled={!canStart} className="mt-4 w-full rounded-full">{starting ? <span role="status" className="inline-flex items-center gap-2"><span className="sr-only">Preparing Your Review…</span><span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-surface/50 border-t-white motion-reduce:animate-none"/>Preparing Your Review…</span> : <>Start Review <span aria-hidden="true">→</span></>}</Button>
          </section></ScrollReveal>

          <ScrollReveal className="order-0 lg:order-2"><section aria-labelledby="scope-mastery-title" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h2 id="scope-mastery-title" className="text-base font-bold tracking-tight text-foreground">Scope Mastery</h2><p className="mt-1 text-xs text-muted">{scopeLabel ?? "Select a scope to view mastery."}</p>
            {hasRequiredScope && scopeMastery !== undefined ? <><MasteryProgressBar className="mt-4" label="Scope mastery progress" ariaLabel={`${scopeLabel} requirement-based mastery progress`} progress={scopeMastery}/>{scopeTypeMastery && <div className="mt-3"><MasteryPills progress={scopeTypeMastery}/></div>}</> : <p className="mt-4 rounded-xl bg-background p-3 text-sm text-muted">Mastery appears after you choose a subject or topic.</p>}
          </section></ScrollReveal>
        </div></div>
      </div>
    </div>
  );
}


