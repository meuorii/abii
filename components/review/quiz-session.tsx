"use client";

import { LearnerNavigation } from "@/components/ui/learner-navigation";

import Link from "next/link";
import { useLayoutEffect, useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useAnimationControls, useReducedMotion, type Variants } from "motion/react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { Button } from "@/components/ui/button";
import { checkboxClassName } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast-provider";
import { notifyAchievementActivity } from "@/lib/badges/client-sync";
import { notifyStateChanged } from "@/components/notifications/notification-context";
import { TypeIcon } from "@/components/review/review-setup";
import { Mascot } from "@/components/ui/mascot";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { QUIZ_TYPE_LABELS, type PublicSession, type QuestionResult, type QuizSummary, type QuizType } from "@/lib/quiz/types";
import { answerPayload, choiceShortcut, plainKey, readAutoSubmit } from "@/lib/quiz/answer-interaction";
import { useQuizHint } from "./use-quiz-hint";
import { BookOpen, Lightbulb, CalendarClock, Circle, CircleCheck, CircleDashed, LoaderCircle, Check, X, ChevronDown, RotateCcw, Sparkles } from "lucide-react";
import { QuizAnswerFeedback } from "@/components/review/quiz-answer-feedback";
import { getQuizAnswerFeedbackContent } from "@/lib/quiz/answer-feedback";
import { QuizCompletion } from "@/components/review/quiz-completion";
import { classifyFinishResponse, isPublicSessionForId, isQuizSummary } from "@/lib/quiz/finish-response.mjs";
import { playAbiiSound, unlockAbiiAudio } from "@/lib/sounds";
import { getAnswerSound, shouldPlayCompletionSound } from "@/lib/sounds-core.mjs";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { firstUnansweredQuestion } from "@/lib/quiz/resume-state";
import { resolveQuizReaction } from "@/lib/quiz/reactions";
import { QuizReactionIndicator } from "@/components/review/quiz-reaction-indicator";
import { claimCompletionCelebration } from "@/lib/quiz/completion-celebration.mjs";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { reviewAgainInput } from "@/lib/quiz/restart-input";
import { displayEnumerationOption } from "@/lib/quiz/option-display";
import { proposedAnswer, truthJudgment, truthSegmentTone } from "@/lib/quiz/true-false-presentation";
import { ReviewFrame } from "./review-frame";
import { proposedAnswerPanel, quizMetadata, quizMetadataGroup, quizProgressTrack, reviewAction, reviewCard, reviewSpacing, reviewFocus, truthSegment, truthTrack } from "./review-layout";

const statusStyles = {
  new: [Circle, "New Card", "bg-secondary-surface text-foreground", "No previous review."],
  scheduled: [CalendarClock, "Scheduled Review", "bg-secondary-surface text-muted", "Due after a correct answer."],
  practice: [RotateCcw, "Needs Practice", "bg-warning-bg text-warning-text", "Reviewing a previous mistake."],
  learning: [CircleDashed, "Learning", "bg-background text-muted", "Building mastery in this mode."],
  mastered: [CircleCheck, "Mastered", "bg-success-bg text-success-text", "Mastery reached in this mode."],
} as const;

function modalOpen() {
  return Boolean(document.querySelector('[aria-modal="true"], dialog[open]'));
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const answerCardVariants: Variants = {
  idle: { scale: 1 },
  selected: { scale: [1, 1.015, 1], transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] } },
};

/** Show the interaction mode; Items is a flashcard format, not a separate quiz mode. */
function questionTypeLabel(type: QuizType): string {
  switch (type) {
    case "enumeration-identification":
      return `Items · ${QUIZ_TYPE_LABELS.identification}`;
    case "enumeration-multiple-choice":
      return `Items · ${QUIZ_TYPE_LABELS["multiple-choice"]}`;
    case "identification":
      return QUIZ_TYPE_LABELS.identification;
    case "multiple-choice":
      return QUIZ_TYPE_LABELS["multiple-choice"];
    case "true-false":
      return QUIZ_TYPE_LABELS["true-false"];
  }
}

function BulbIcon() { return <Lightbulb className="h-4 w-4" aria-hidden="true" />; }
function CheckIcon() { return <Check className="h-5 w-5" aria-hidden="true" />; }
function CrossIcon() { return <X className="h-5 w-5" aria-hidden="true" />; }

function SelectionMark({ reduceMotion }: { reduceMotion: boolean }) {
  return <AnimatePresence initial={false}>
    <m.span key="selected" initial={reduceMotion ? false : { opacity: 0, scale: 0.72 }} animate={{ opacity: 1, scale: 1 }} exit={reduceMotion ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0, scale: 0.82, transition: { duration: 0.14 } }} transition={reduceMotion ? { duration: 0.01 } : { type: "spring", duration: 0.26, bounce: 0.16 }} className="text-primary">
      <Check className="size-5" strokeWidth={2.8} aria-hidden="true" />
    </m.span>
  </AnimatePresence>;
}

function GradedMark({ correct, reduceMotion }: { correct: boolean; reduceMotion: boolean }) {
  return <m.span initial={reduceMotion ? false : { opacity: 0, scale: 0.78 }} animate={{ opacity: 1, scale: 1 }} transition={reduceMotion ? { duration: 0.01 } : { type: "spring", duration: 0.28, bounce: 0.12 }} className={correct ? "text-success" : "text-error"}>
    {correct ? <CheckIcon /> : <CrossIcon />}
  </m.span>;
}


function ProgressPanel({ answered, correct, incorrect, mastered, cards }: { answered: number; correct: number; incorrect: number; mastered: number; cards: number }) {
  return <section aria-labelledby="session-progress-title" className="min-w-0">
    <h2 id="session-progress-title" className="text-base font-semibold">This Session</h2>
    <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
      {([["Answered", answered], ["Correct", correct], ["Incorrect", incorrect], ["Cards mastered", `${mastered}/${cards}`]] as const)
        .map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd></div>)}
    </dl>
  </section>;
}

export function QuizSession({ initial, firstName }: { initial: PublicSession; firstName: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const reduceMotion = Boolean(useReducedMotion());
  const answerShakeControls = useAnimationControls();
  const [currentSession, setCurrentSession] = useState(initial);
  const [questions, setQuestions] = useState(initial.questions);
  const total = questions.length;
  const [roundNotice, setRoundNotice] = useState("");
  const [mastery, setMastery] = useState<Record<number, number>>(initial.mastery);
  const [ready, setReady] = useState(false);
  const [autoSubmit, setAutoSubmit] = useState(true);
  const [radioFocus, setRadioFocus] = useState<number | null>(null);
  const [retryBody, setRetryBody] = useState<string | null>(null);
  const [autoNext, setAutoNext] = useState(false);
  const [autoSeconds, setAutoSeconds] = useState(3);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [results, setResults] = useState<Record<number, QuestionResult>>(initial.results);
  const [index, setIndex] = useState(() => {
    return firstUnansweredQuestion(questions.map((q) => ({ ...q, answered: Boolean(initial.results[q.index]) })));
  });
  const summary = currentSession.summary;
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedTruth, setSelectedTruth] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [itemAnswers, setItemAnswers] = useState<string[]>([]);
  const [openHintFor, setOpenHintFor] = useState<string | null>(null);
  const [reading, setReading] = useState<{ attempt: string; graded: boolean; open: boolean }>();
  const [answerExpanded, setAnswerExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [againBusy, setAgainBusy] = useState(false);
  const [againError, setAgainError] = useState("");
  const [exitConfirm, setExitConfirm] = useState(false);
  const [exitDestination, setExitDestination] = useState("/review");
  const [celebrationSessionId, setCelebrationSessionId] = useState<string | null>(null);
  const activeAttempt = useRef("");
  const primaryRef = useRef<HTMLButtonElement>(null);
  const busyRef = useRef(false);
  const restartPending = useRef(false);
  const completionSoundSessionsRef = useRef(new Set<string>());
  const celebratedSessionsRef = useRef(new Set<string>());
  const nextRef = useRef<() => void>(() => {});
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLInputElement | null>>([]);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const truthRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const question = questions[index];
  const result = question ? results[question.index] : undefined;
  const answeredCount = Object.keys(results).length;
  const correctCount = Object.values(results).filter((r) => r.correct).length;
  const incorrectCount = answeredCount - correctCount;
  const isLast = index >= total - 1;
  const target = initial.masteryTarget;
  const cardIndexes = [...new Set(questions.map((q) => q.cardIndex))];
  const cardTotal = cardIndexes.length;
  const masteredCount = cardIndexes.filter((c) => (mastery[c] ?? 0) >= target).length;
  const currentStreak = question ? Math.min(mastery[question.cardIndex] ?? 0, target) : 0;
  const currentRound = question?.round ?? 1;
  const activeRoundQuestions = questions.filter((candidate) => candidate.round === currentRound);
  const currentRoundStartIndex = activeRoundQuestions[0]?.index ?? 0;
  const activeRoundAnswered = activeRoundQuestions.length > 0 && activeRoundQuestions.every((candidate) => Boolean(results[candidate.index]));
  const pendingMasteryCards = cardIndexes.filter((cardIndex) => (mastery[cardIndex] ?? 0) < target);
  const typeLabel = QUIZ_TYPE_LABELS[initial.type];
  const hasResult = Boolean(result);
  const questionType = question?.type;

  const attempt = `${initial.id}:${question?.index}:${currentRound}`;
  const hints = useQuizHint(initial.id, question, currentSession.status === "active" && Boolean(question));
  const hintOpen = openHintFor === attempt && !hasResult;
  const setHintOpen = (open: boolean) => setOpenHintFor(open ? attempt : null);
  const exhausted = hints.balance?.remaining === 0 && !hints.hint && !hints.offline && !hints.uncertain;
  const explanation = result?.gradedExplanation ?? question?.explanation;
  const explanationOpen = Boolean(explanation) &&
    (reading?.attempt === attempt && reading.graded === hasResult ? reading.open : hasResult);
  const status = question?.incorrectLastRound ? "practice" : question?.learningStatus;
  const [StatusIcon, statusLabel, statusClass, description] = status && Object.hasOwn(statusStyles, status)
    ? statusStyles[status] : [];
  const locked = busy || hints.pending || Boolean(result) || Boolean(retryBody);

  useLayoutEffect(() => {
    activeAttempt.current = attempt;
    busyRef.current = false;
    return () => { activeAttempt.current = ""; };
  }, [attempt]);

  useLayoutEffect(() => {
    if (!busy) busyRef.current = false;
  }, [busy, result, error, retryBody]);

  const feedbackContent = result && typeof result.correct === "boolean" && question ? getQuizAnswerFeedbackContent(question, result, selectedTruth) : undefined;
  const gradedAnswer = feedbackContent?.answer;
  const answerText = Array.isArray(gradedAnswer) ? gradedAnswer.join(", ") : gradedAnswer ?? "";
  const longAnswer = answerText.length > 140 || (Array.isArray(gradedAnswer) && gradedAnswer.length > 4);

  const autoDelay = result?.correct ? autoSeconds : autoSeconds * 2;

  function completeSession(session: PublicSession, newlyCompleted: boolean) {
    setCurrentSession(session);
    if (newlyCompleted && session.status === "completed" && session.summary && shouldPlayCompletionSound(session.id, completionSoundSessionsRef.current)) {
      playAbiiSound("complete");
    }
  }

  useEffect(() => {
    try {
      setAutoSubmit(readAutoSubmit(window.localStorage.getItem("abii-auto-submit")));
      const saved = window.localStorage.getItem("abii-auto-next");
      if (saved) {
        const parsed = JSON.parse(saved) as { on?: boolean; seconds?: number };
        if (typeof parsed.on === "boolean") setAutoNext(parsed.on);
        if (parsed.seconds && [2, 3, 5].includes(parsed.seconds)) setAutoSeconds(parsed.seconds);
      }
    } catch {
      /* storage unavailable: keep defaults */
    }
  }, []);

  function saveSubmit(on: boolean) {
    setRadioFocus(null);
    setAutoSubmit(on);
    try {
      window.localStorage.setItem("abii-auto-submit", String(on));
    } catch { /* Keep the in-memory preference. */ }
  }

  function saveAuto(on: boolean, seconds: number) {
    setAutoNext(on);
    setAutoSeconds(seconds);
    try {
      window.localStorage.setItem("abii-auto-next", JSON.stringify({ on, seconds }));
    } catch {
      /* ignore */
    }
  }

  useLayoutEffect(() => {
    nextRef.current = next;
  });

  // Auto-next: after an answer is shown, advance on its own. Wrong answers get twice as long to read.
  useLayoutEffect(() => {
    if (!ready || !autoNext || !hasResult || summary || exitConfirm || busy || error || explanationOpen || currentSession.status !== "active") {
      setCountdown(null);
      return;
    }
    let remaining = autoDelay;
    setCountdown(remaining);
    const timer = setInterval(() => {
      if (modalOpen() || activeAttempt.current !== attempt) return;
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(timer);
        setCountdown(null);
        nextRef.current();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [ready, autoNext, hasResult, attempt, autoDelay, summary, exitConfirm, busy, error, explanationOpen, currentSession.status]);

  useEffect(() => {
    if (!ready || busy || modalOpen() || (document.activeElement !== document.body && document.activeElement !== primaryRef.current)) return;
    if (hasResult || retryBody) {
      primaryRef.current?.focus({ preventScroll: true });
      return;
    }
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const field = questionType === "identification" ? inputRef.current :
      questionType === "enumeration-identification" ? itemRefs.current[0] : null;
    if (field && !field.disabled) field.focus({ preventScroll: true });
  }, [ready, attempt, questionType, hasResult, retryBody, busy]);

  useLayoutEffect(() => {
    if (!ready || !question || summary || currentSession.status !== "active" || busy || exitConfirm) return;
    function shortcut(event: KeyboardEvent) {
      if (!plainKey(event) || modalOpen() || busyRef.current || activeAttempt.current !== attempt) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select,[role=textbox]"))) return;
      if (result && event.key === "Enter") {
        if (target instanceof Element && target.closest("button,a,summary,[role=button]")) return;
        event.preventDefault();
        nextRef.current();
      } else if (!locked) {
        const choice = choiceShortcut(question, event.key);
        if (choice === null) return;
        event.preventDefault();
        if (typeof choice === "boolean") chooseTruth(choice);
        else chooseOption(choice);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });

  if (summary || currentSession.status === "completed") {
    return (
      <QuizCompletion session={currentSession} firstName={firstName} againBusy={againBusy} againError={againError} onAgain={restart} celebrate={celebrationSessionId === currentSession.id} />
    );
  }
  if (!question) return <div className="m-4 rounded-2xl border border-border bg-surface p-6 text-sm text-muted">This quiz session has no available question. <Link href="/review" className="font-semibold text-primary underline">Back to Review</Link></div>;

  const selOption = result?.selectedIndex ?? selectedOption;
  const gradedTruth = result && question.type === "true-false" ? truthJudgment(result, selectedTruth) : null;
  const selTruth = gradedTruth ? gradedTruth.submitted : selectedTruth;
  const typed = result?.userAnswer ?? text;
  const itemCount = question.itemCount ?? 0;
  const enumTyped = result?.userAnswers ?? Array.from({ length: itemCount }, (_, i) => itemAnswers[i] ?? "");
  const hasDraft = !result && (question.type === "identification" ? Boolean(text.trim()) : question.type === "enumeration-identification" ? itemAnswers.some((answer) => answer.trim()) : false);
  const hasSelection = !result && (question.type === "multiple-choice" || question.type === "enumeration-multiple-choice" ? selOption !== null : question.type === "true-false" ? selTruth !== null : false);
  const reactionSeed = question.index * 17 + currentRound * 7 + (selOption ?? (selTruth === true ? 1 : selTruth === false ? 2 : 0));
  const requestExit = (destination: string) => {
    if (busyRef.current || hints.isRevealing()) return;
    if (hasDraft || hasSelection) { setExitDestination(destination); setExitConfirm(true); }
    else router.push(destination);
  };
  const reaction = resolveQuizReaction({ gradedResult: result ? { correct: result.correct } : null, hasSelection, hasDraft, seed: reactionSeed });
  const radioIndex = (autoSubmit ? radioFocus : null) ?? selOption ?? (selTruth === false ? 1 : 0);
  const draft = answerPayload(question, selectedTruth ?? selectedOption, text, itemAnswers);
  const canSubmit = !busy && !hints.pending && !result && Boolean(retryBody || draft);

  async function restart() {
    if (restartPending.current) return;
    restartPending.current = true;
    setAgainBusy(true);
    setAgainError("");
    try {
      const response = await fetch("/api/quiz/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reviewAgainInput(initial)) });
      const data = (await response.json().catch(() => ({}))) as { sessionId?: string; error?: string };
      if (!response.ok || !data.sessionId) {
        const message = data.error || "We couldn’t start a new review. Please try again.";
        setAgainError(message);
        toast({ kind: "error", title: "Couldn’t start review again", message });
        restartPending.current = false;
      setAgainBusy(false);
        return;
      }
      toast({ kind: "success", title: "New review started", message: "Your flashcards are ready." });
      router.push(`/review/quiz/${data.sessionId}`);
    } catch {
      const message = "You seem to be offline. Check your connection and try again.";
      setAgainError(message);
      toast({ kind: "error", title: "Connection hiccup", message });
      restartPending.current = false;
      setAgainBusy(false);
    }
  }

  async function submit(choice?: boolean | number) {
    if (busyRef.current || hints.isRevealing() || result || !question || exitConfirm || modalOpen() || activeAttempt.current !== attempt) return;
    const payload = choice === undefined ? draft : answerPayload(question, choice, text, itemAnswers);
    if (!payload && !retryBody) return;
    const body = retryBody ?? JSON.stringify({ questionIndex: question.index, ...payload });
    busyRef.current = true;
    setBusy(true);
    setError("");
    unlockAbiiAudio();
    try {
      const response = await fetch(`/api/quiz/${initial.id}/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
      const data = (await response.json().catch(() => ({}))) as { result?: QuestionResult; mastery?: Record<number, number>; duplicate?: boolean; error?: string };
      if (activeAttempt.current !== attempt) return;
      if (!response.ok || typeof data?.result?.correct !== "boolean") {
        setRetryBody(body);
        if ([401, 404, 409].includes(response.status)) router.refresh();
        setError(data?.error || "We couldn’t save that answer. Please try again.");
        toast({ kind: "error", title: "Answer not confirmed", message: data?.error || "Please try submitting your answer again." });
        return;
      }
      setRetryBody(null);
      const saved = data.result;
      if (!data.duplicate) notifyAchievementActivity();
      const answerSound = getAnswerSound(saved, data.duplicate);
      if (answerSound) playAbiiSound(answerSound);
      setResults((current) => ({ ...current, [question.index]: saved }));
      if (data.mastery) setMastery(data.mastery);
      setCurrentSession((current) => ({ ...current, results: { ...current.results, [question.index]: saved }, mastery: data.mastery ?? current.mastery }));
    } catch {
      if (activeAttempt.current !== attempt) return;
      setRetryBody(body);
      setError("You seem to be offline. Check your connection and try again.");
      toast({ kind: "error", title: "Connection hiccup", message: "Your answer could not be saved. Check your connection and retry." });
    } finally {
      if (activeAttempt.current === attempt) setBusy(false);
    }
  }

  async function next() {
    if (busyRef.current || hints.isRevealing() || exitConfirm || !result || modalOpen() || activeAttempt.current !== attempt) return;
    busyRef.current = true;
    setCountdown(null);
    setRadioFocus(null);
    setError("");
    if (!isLast) {
      setIndex(index + 1);
      setSelectedOption(null);
      setSelectedTruth(null);
      setText("");
      setItemAnswers([]);
      setAnswerExpanded(false);
      return;
    }
    setBusy(true);
    unlockAbiiAudio();
    try {
      const response = await fetch(`/api/quiz/${initial.id}/finish`, { method: "POST" });
      const data = (await response.json().catch(() => null)) as { summary?: QuizSummary; retry?: boolean; transitioned?: boolean; session?: unknown; error?: string } | null;
      if (activeAttempt.current !== attempt) return;
      if (!response.ok) {
        const message = data?.error || "We could not finish this review. Please try again.";
        setError(message);
        toast({ kind: "error", title: "Couldn’t finish review", message });
        return;
      }
      const outcome = classifyFinishResponse(data, initial.id);
      if (outcome.kind === "retry") {
        const retrySession = outcome.session;
        const nextQuestions = retrySession.questions;
        const nextResults = retrySession.results;
        const first = firstUnansweredQuestion(nextQuestions.map((q) => ({ ...q, answered: Boolean(nextResults[q.index]) })));
        const round = nextQuestions[first >= 0 ? first : nextQuestions.length - 1]?.round ?? 2;
        const roundQuestions = nextQuestions.filter((q) => q.round === round);
        const hasIncorrectToReview = roundQuestions.some((q) => q.incorrectLastRound);
        setCurrentSession(retrySession);
        setQuestions(nextQuestions);
        setResults(nextResults);
        setMastery(retrySession.mastery);
        setIndex(first >= 0 ? first : 0);
        setSelectedOption(null);
        setSelectedTruth(null);
        setText("");
        setItemAnswers([]);
        setAnswerExpanded(false);
        setRoundNotice(`${hasIncorrectToReview ? `Round ${round} — Let's review your mistakes first. Questions you missed in the previous round will appear first, followed by cards that still need more practice.` : `Round ${round} — Keep building your mastery. You're making progress! A few more correct answers will help you complete these cards.`} These cards need ${target} consecutive correct answers in ${QUIZ_TYPE_LABELS[initial.type]}; a wrong answer resets this quiz type's streak.`);
        toast({ kind: "info", title: `Round ${round} started`, message: hasIncorrectToReview ? "Questions you missed will appear first." : "Keep going — these cards need a little more practice." });
        return;
      }
      if (outcome.kind === "complete") {
        notifyAchievementActivity();
        const newlyCompleted = data?.transitioned === true;
        if (newlyCompleted) notifyStateChanged();
        completeSession(outcome.session, newlyCompleted);
        if (claimCompletionCelebration(outcome.session.id, newlyCompleted, celebratedSessionsRef.current)) {
          setCelebrationSessionId(outcome.session.id);
        }
        toast({ kind: "success", title: "Review complete! 🎉", message: `You finished ${outcome.session.summary.cards} cards. Great work showing up to study!` });
        return;
      }

      // Recover an inconsistent successful response from the authenticated user's saved session.
      const recoveredResponse = await fetch(`/api/quiz/${initial.id}/finish`, { method: "GET", cache: "no-store" });
      const recoveredData = (await recoveredResponse.json().catch(() => null)) as { session?: unknown } | null;
      if (activeAttempt.current !== attempt) return;
      const recoveredSession = isPublicSessionForId(recoveredData?.session, initial.id) ? recoveredData.session : null;
      if (recoveredSession?.status === "completed" && isQuizSummary(recoveredSession.summary)) {
        notifyAchievementActivity();
        completeSession(recoveredSession, true);
        toast({ kind: "success", title: "Review complete!", message: `You finished ${recoveredSession.summary.cards} cards. Great work showing up to study!` });
        return;
      }
      if (recoveredSession?.status === "active") {
        setSelectedOption(null);
        setSelectedTruth(null);
        setText("");
        setItemAnswers([]);
        setAnswerExpanded(false);
        setCurrentSession(recoveredSession);
        setQuestions(recoveredSession.questions);
        setResults(recoveredSession.results);
        setMastery(recoveredSession.mastery);
        const first = recoveredSession.questions.findIndex((q) => !recoveredSession.results[q.index]);
        setIndex(first >= 0 ? first : Math.max(recoveredSession.questions.length - 1, 0));
      }
      const message = "The finish response was incomplete. We restored the latest saved session; please try finishing again.";
      setError(message);
      toast({ kind: "error", title: "Couldn’t load completed review", message });
    } catch {
      if (activeAttempt.current !== attempt) return;
      const message = "You seem to be offline. Check your connection and try again.";
      setError(message);
      toast({ kind: "error", title: "Connection hiccup", message });
    } finally {
      if (activeAttempt.current === attempt) setBusy(false);
    }
  }

  function onFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || result) return;
    if (!canSubmit) {
      setError(question.type === "enumeration-identification" ? "Enter at least one item before submitting." : question.type === "identification" ? "Enter your answer before submitting." : "Choose an answer before submitting.");
      if (question.type === "identification") inputRef.current?.focus();
      else if (question.type === "enumeration-identification") itemRefs.current.find((input) => input)?.focus();
      else if (question.type === "true-false") truthRefs.current[0]?.focus();
      else optionRefs.current[0]?.focus();
      if (!reduceMotion) void answerShakeControls.start({ x: [0, -3, 3, -2, 0], transition: { duration: 0.28, ease: "easeOut" } });
      return;
    }
    void submit();
  }

  const roundTotal = activeRoundQuestions.length;
  const roundAnswered = activeRoundQuestions.filter(candidate => results[candidate.index]).length;
  const roundQuestion = activeRoundQuestions.findIndex(candidate => candidate.index === question.index) + 1;
  const progressPct = roundTotal ? Math.round((roundAnswered / roundTotal) * 100) : 0;
  const upcoming = question ? activeRoundQuestions.filter((candidate) => candidate.index > question.index && !results[candidate.index]) : [];

  function typedEnter(event: ReactKeyboardEvent<HTMLInputElement>, field?: number) {
    if (event.key !== "Enter") return;
    const allowed = plainKey(event.nativeEvent);
    event.preventDefault();
    if (!allowed || locked || modalOpen()) return;
    if (field !== undefined && field < itemCount - 1) itemRefs.current[field + 1]?.focus();
    else event.currentTarget.form?.requestSubmit();
  }

  function chooseOption(next: number) {
    if (locked || busyRef.current || hints.isRevealing() || activeAttempt.current !== attempt) return;
    setSelectedOption(next);
    if (autoSubmit) void submit(next);
    if (error) setError("");
  }
  function chooseTruth(next: boolean) {
    if (locked || busyRef.current || hints.isRevealing() || activeAttempt.current !== attempt) return;
    setSelectedTruth(next);
    if (autoSubmit) void submit(next);
    if (error) setError("");
  }
  function moveRadioSelection(event: ReactKeyboardEvent<HTMLButtonElement>, index: number, count: number, select: (next: number) => void, refs: Array<HTMLButtonElement | null>) {
    if (locked || !plainKey(event.nativeEvent) || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || count < 1) return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const next = (index + direction + count) % count;
    if (autoSubmit) setRadioFocus(next);
    else select(next);
    refs[next]?.focus();
  }

  function optionClass(i: number) {
    const base = `${reviewSpacing.choice} flex w-full items-center rounded-xl border text-left text-sm font-medium transition-[border-color,background-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-1 md:text-[15px]`;
    if (result) {
      if (i === result.correctIndex) return `${base} border-success bg-success-bg text-success-text`;
      if (i === selOption) return `${base} border-error bg-error-bg text-error-text`;
      return `${base} border-transparent bg-background text-muted`;
    }
    return i === selOption ? `${base} border-primary bg-secondary-surface text-foreground` : `${base} border-transparent bg-background text-foreground hover:bg-surface-hover`;
  }
  function letterClass(i: number) {
    const base = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold md:h-8 md:w-8";
    if (result) {
      if (i === result.correctIndex) return `${base} bg-surface text-success-text`;
      if (i === selOption) return `${base} bg-surface text-error-text`;
      return `${base} bg-surface text-muted`;
    }
    return selOption === i ? `${base} bg-primary text-primary-foreground` : `${base} bg-surface text-primary`;
  }



  const hero = <AbiiPageHero variant="quiz-session" headingId="quiz-hero-title" eyebrow={<p>One question at a time</p>}
    title={<h1 className="abii-hero-heading">Let&apos;s put your knowledge to the <span className="abii-hero-emphasis">test!</span></h1>}
    description={<p>Take your time and trust what you&apos;ve learned.</p>} mascotSrc="/dashboard-hero/review.png" mascotAlt="" priority animateEntrance={false} />;
  const navigation = <LearnerNavigation items={[{ label: "Review", onClick: () => requestExit("/review") }, { label: initial.subjectName, ...(initial.subjectId ? { onClick: () => requestExit(`/subjects/${initial.subjectId}`) } : {}) }, { label: typeLabel }]}
    back={{ label: "Review", onClick: () => requestExit("/review"), disabled: busy }} action={<Button type="button" variant="outline" disabled={busy} onClick={() => requestExit("/review")}>Exit Quiz</Button>} />;

  return <ReviewFrame hero={hero} navigation={navigation} skeleton={<PageLoadingSkeleton variant="quiz" quizRenderer={question.type} quizItemCount={question.itemCount} quizOptionCount={question.options?.length} quizHasHint quizHasFeedback={gradedAnswer !== undefined} quizExplanation={Boolean(explanation)} />}
    onReady={() => setReady(true)}>
      <ScrollReveal preset="card" revealOnFocus><section aria-labelledby="question-heading" className={reviewCard}>
          <div className={quizMetadata}>
            <div className={quizMetadataGroup} aria-label="Quiz progress" role="group">
              <p className="flex flex-wrap items-center gap-x-2" aria-live="polite">
                <span className="font-semibold">Round {currentRound}</span>
                <span className="border-l border-border pl-2 font-medium">Question {roundQuestion} of {roundTotal}</span>
              </p>
              <div className="inline-flex items-center gap-1.5">
                <div className={quizProgressTrack} role="progressbar" aria-label="Answered questions in this round"
                  aria-valuemin={0} aria-valuemax={roundTotal} aria-valuenow={roundAnswered} aria-valuetext={`${roundAnswered} of ${roundTotal} answered, ${progressPct}%`}>
                  <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${progressPct}%` }} />
                </div>
                <span aria-hidden="true" className="font-semibold tabular-nums text-muted">{progressPct}%</span>
              </div>
              <span className="tabular-nums text-muted">{roundAnswered} answered</span>
            </div>
            <div className={quizMetadataGroup}>
              <span className="inline-flex items-center gap-1" role="group" aria-label={`Card mastery ${currentStreak} of ${target}`} title="Correct in a row for this card">
                <span className="mr-1 text-muted">Mastery</span>
                {Array.from({ length: target }, (_, i) => <span key={i} aria-hidden="true" className={`size-2 rounded-full ${i < currentStreak ? "bg-primary" : "bg-border"}`} />)}
              </span>
              {StatusIcon && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${statusClass}`}>
                <StatusIcon className="size-3.5 shrink-0" aria-hidden="true" />{statusLabel}
                <span className="sr-only">{description}</span>
              </span>}
            </div>
          </div>
          {roundNotice && currentRound > 1 && <p role="status" className="mt-3 rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-muted">{roundNotice}</p>}

          {isLast && <p role="status" className="mt-3 rounded-xl bg-background p-3 text-sm text-muted">
            {busy && result ? "Finishing this round and checking saved answers…" : !result ? "This is the final question in this round." : pendingMasteryCards.length ? "The next round depends on the saved mastery results." : "Mastery target reached. Finish the round to confirm your results."}
          </p>}
          <p className="mt-4 flex items-center gap-2 text-xs font-medium text-muted">
            <TypeIcon type={question.type} className="size-4 shrink-0 text-primary" />{questionTypeLabel(question.type)}
          </p>
          <h2 id="question-heading" className={`${reviewSpacing.heading} whitespace-pre-wrap break-words text-lg font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-xl`}><span key={`${question.index}-${currentRound}`} className="abii-question-enter">{question.prompt}</span></h2>
          {result && feedbackContent && gradedAnswer !== undefined && (
            <QuizAnswerFeedback
              correct={result.correct}
              answer={gradedAnswer}
              answerText={answerText}
              responseText={feedbackContent.responseText}
              answerLabel={feedbackContent.answerLabel}
              longAnswer={longAnswer}
              expanded={answerExpanded}
              onToggleExpanded={() => setAnswerExpanded((open) => !open)}
            />
          )}
          {explanation && <div className={`${reviewSpacing.heading} rounded-xl bg-background ${reviewSpacing.panel}`}>
            <button type="button" className={`flex min-h-11 w-full items-center gap-3 rounded-lg text-left ${reviewFocus}`}
              aria-expanded={explanationOpen} aria-controls="concept-copy"
              onClick={() => setReading({ attempt, graded: hasResult, open: !explanationOpen })}>
              <BookOpen aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 text-sm font-semibold">Explanation<span className="block font-normal text-muted">Understand the concept</span></span>
              <ChevronDown aria-hidden="true" className={`size-4 shrink-0 motion-safe:transition-transform ${explanationOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="concept-copy" hidden={!explanationOpen} className="mt-4 space-y-3">
              <p className="whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere]">{explanation}</p>
              {result && autoNext && <p role="status" className="text-sm text-muted">Auto-next paused for reading.</p>}
            </div>
          </div>}
          {question.type === "true-false" && (
            <div className={proposedAnswerPanel}>
              <p className="text-sm font-medium text-muted">Proposed answer</p>
              <p className="whitespace-pre-wrap text-xl font-semibold leading-snug text-foreground [overflow-wrap:anywhere] @[39rem]:text-[1.625rem]">{proposedAnswer(question.statement)}</p>
            </div>
          )}

          <form onSubmit={onFormSubmit} onKeyDownCapture={event => {
            if (event.target instanceof HTMLButtonElement && ["Enter", " "].includes(event.key) && !plainKey(event.nativeEvent)) event.preventDefault();
          }} className={`${reviewSpacing.heading} ${reviewSpacing.groups} flex min-w-0 flex-1 flex-col`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[15px] font-semibold text-foreground md:text-base">{question.type === "true-false" || question.type.includes("multiple-choice") ? "Choose your answer" : question.type === "enumeration-identification" ? "Your answers" : "Your answer"}</p>
              {question.type === "enumeration-identification" && <span className="text-xs tabular-nums text-muted">{enumTyped.filter(item => item.trim()).length} of {itemCount} filled</span>}
            </div>
            <m.div className={`min-w-0 ${reviewSpacing.answers}`} initial={false} animate={answerShakeControls}>
            {(question.type === "multiple-choice" || question.type === "enumeration-multiple-choice") && (
              <div role="radiogroup" aria-labelledby="question-heading" aria-describedby={error ? "quiz-answer-error" : undefined} className={reviewSpacing.answers}>
                {(question.options ?? []).map((option, i) => (
                  <m.button key={i} ref={(element) => { optionRefs.current[i] = element; }} type="button" role="radio" aria-keyshortcuts={i < 4 ? String(i + 1) : undefined} aria-checked={selOption === i} tabIndex={radioIndex === i ? 0 : -1} disabled={locked} onClick={() => chooseOption(i)} onKeyDown={(event) => moveRadioSelection(event, i, question.options?.length ?? 0, chooseOption, optionRefs.current)} className={optionClass(i)} variants={answerCardVariants} initial={false} animate={reduceMotion ? "idle" : selOption === i ? "selected" : "idle"}>
                    <m.span className={letterClass(i)} animate={reduceMotion ? { scale: 1 } : selOption === i ? { scale: [1, 1.12, 1] } : { scale: 1 }} transition={{ duration: reduceMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}>{LETTERS[i] ?? i + 1}</m.span>
                    <span className="min-w-0 flex-1 break-words leading-5">
                      {question.type === "enumeration-multiple-choice" ? displayEnumerationOption(option) : option}
                    </span>
                    <span className="grid size-5 shrink-0 place-items-center">
                      {result && i === result.correctIndex && <GradedMark correct reduceMotion={reduceMotion} />}
                      {result && i === selOption && i !== result.correctIndex && <GradedMark correct={false} reduceMotion={reduceMotion} />}
                      {!result && selOption === i && <SelectionMark reduceMotion={reduceMotion} />}
                    </span>
                  </m.button>
                ))}
              </div>
            )}

            {question.type === "enumeration-identification" && (
              <fieldset className={reviewSpacing.answers} disabled={locked}>
                <legend className="sr-only">Type all {itemCount} items. Any order is accepted.</legend>
                <p className="mb-3 text-xs text-muted">{enumTyped.filter((answer) => answer.trim()).length} of {itemCount} completed</p>
                {Array.from({ length: result ? enumTyped.length : itemCount }, (_, i) => {
                  const state = result ? (result.itemCorrect?.[i] ? "ok" : "bad") : "idle";
                  return (
                    <div key={i} className="flex min-w-0 items-center gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-primary md:size-8">{i + 1}.</span>
                      <m.input
                        ref={(el) => { itemRefs.current[i] = el; }}
                        aria-label={`Item ${i + 1}`}
                        aria-describedby={error ? "quiz-answer-error" : undefined}
                        value={enumTyped[i] ?? ""}
                        onChange={(e) => { setItemAnswers((cur) => { const copy = Array.from({ length: itemCount }, (_, k) => cur[k] ?? ""); copy[i] = e.target.value; return copy; }); if (error) setError(""); }}
                        onKeyDown={event => typedEnter(event, i)}
                        whileFocus={reduceMotion ? undefined : { scale: 1.006 }}
                        transition={{ type: "spring", duration: 0.24, bounce: 0.08 }}
                        maxLength={120}
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        placeholder={`Item ${i + 1}`}
                        className={`h-12 min-w-0 w-full rounded-xl border-0 border-b-2 px-3.5 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-hover/20 disabled:cursor-not-allowed ${state === "ok" ? "border-b-success bg-success-bg" : state === "bad" ? "border-b-error bg-error-bg" : "border-b-primary bg-background"}`}
                      />
                    </div>
                  );
                })}
                {result && (result.missingItems?.length ?? 0) > 0 && (
                  <p className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-muted"><span className="font-semibold text-foreground">Missing or not matched: </span>{result.missingItems?.join(", ")}</p>
                )}
              </fieldset>
            )}

            {question.type === "true-false" && (
              <div role="radiogroup" aria-label="True or False" aria-describedby={error ? "quiz-answer-error" : undefined} className={truthTrack}>
                {[true, false].map((value, i) => {
                  const Icon = value ? Check : X;
                  const tone = truthSegmentTone(value, selTruth, gradedTruth);
                  const surface = {
                    neutral: "text-foreground enabled:hover:bg-surface-hover",
                    selected: "bg-primary text-primary-foreground enabled:hover:bg-primary-hover",
                    correct: "bg-success-bg text-success-text",
                    incorrect: "bg-error-bg text-error-text",
                  }[tone];
                  return (
                    <button key={String(value)} ref={element => { truthRefs.current[i] = element; }} type="button" role="radio"
                      aria-keyshortcuts={value ? "T" : "F"} aria-checked={selTruth === value} tabIndex={radioIndex === i ? 0 : -1}
                      disabled={locked} onClick={() => chooseTruth(value)}
                      onKeyDown={event => moveRadioSelection(event, i, 2, next => chooseTruth(next === 0), truthRefs.current)}
                      className={`${truthSegment} ${surface} ${reviewFocus} focus-visible:z-10 transition-colors duration-200 ease-out
                        motion-safe:transition-[background-color,color,scale] motion-safe:enabled:active:scale-[.975]`}>
                      <Icon aria-hidden="true" className={`size-4 shrink-0 ${tone === "neutral" ? "text-primary" : ""}`} />
                      <span>{value ? "True" : "False"}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {question.type === "identification" && (
              <div>
                <label htmlFor="identification-answer" className="sr-only">Your answer</label>
                <m.input ref={inputRef} onKeyDown={event => typedEnter(event)} id="identification-answer" aria-describedby={error ? "quiz-answer-error" : undefined} value={typed} onChange={(e) => { setText(e.target.value); if (error) setError(""); }} whileFocus={reduceMotion ? undefined : { scale: 1.006 }} transition={{ type: "spring", duration: 0.24, bounce: 0.08 }} disabled={locked} maxLength={500} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Recall and type your answer…" className={`h-12 w-full rounded-xl border-0 border-b-2 px-4 text-sm outline-none transition-[border-color,background-color,box-shadow] duration-200 placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-hover/20 disabled:cursor-not-allowed ${result ? (result.correct ? "border-b-success bg-success-bg" : "border-b-error bg-error-bg") : "border-b-primary bg-background"}`} />
              </div>
            )}

            <div key={`${question.index}-${currentRound}`} className="min-h-[34px] pt-1">
              <QuizReactionIndicator reaction={reaction} />
            </div>

            </m.div>

            {hintOpen && hints.hint && (
              <div className={`flex gap-3 rounded-xl border border-border bg-background ${reviewSpacing.panel}`}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-surface text-primary"><BulbIcon /></span>
                <div className="min-w-0 flex-1"><p className="text-sm font-bold text-foreground">Hint</p><p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted">{hints.hint}</p><button type="button" onClick={() => setHintOpen(false)} className="mt-2 min-h-11 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Got it</button></div>
              </div>
            )}

            <div className={`mt-auto border border-border text-xs text-muted ${reviewSpacing.automatic}`}>
              <div className="min-w-0 space-y-1">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-foreground">
                  <input type="checkbox" checked={autoSubmit} aria-describedby="submit-help" onChange={e => saveSubmit(e.target.checked)} className={`${checkboxClassName} h-4 w-4 shrink-0`} />
                  Auto-submit
                </label>
                <p id="submit-help" className="leading-5">Check selections immediately. Typed answers always wait for you to submit.</p>
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-3">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-foreground">
                    <input type="checkbox" checked={autoNext} aria-describedby="next-help" onChange={e => saveAuto(e.target.checked, autoSeconds)} className={`${checkboxClassName} h-4 w-4 shrink-0`} />
                    Auto-next
                  </label>
                  <label className="flex items-center gap-2">
                    after
                    <select aria-label="Auto-next delay" value={autoSeconds} onChange={e => saveAuto(autoNext, Number(e.target.value))} disabled={!autoNext} className="min-h-11 rounded-lg border border-border bg-surface px-2 py-1 text-xs disabled:opacity-50">
                      <option value={2}>2s</option>
                      <option value={3}>3s</option>
                      <option value={5}>5s</option>
                    </select>
                  </label>
                </div>
                <p id="next-help" className="leading-5">Move on after feedback. Wrong answers wait twice as long.</p>
              </div>
            </div>

            {error && <p id="quiz-answer-error" role="alert" className="rounded-xl border border-border bg-error-bg px-3.5 py-3 text-sm text-error-text">{error}</p>}

            <div className={reviewSpacing.sessionActions}>
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <Button type="button" variant="outline" size="md" aria-expanded={hintOpen && Boolean(hints.hint)}
                  disabled={hints.pending || busy || !!retryBody || !!result || (!hints.hint && (!question.hasHint || exhausted))}
                  onClick={async () => {
                    if (hints.hint) return setHintOpen(!hintOpen);
                    if (busyRef.current || result || activeAttempt.current !== attempt) return;
                    const index = await hints.reveal();
                    if (index === question.index && activeAttempt.current === attempt) setHintOpen(true);
                  }} className="min-h-11 w-full flex-wrap rounded-full text-xs sm:w-auto">
                  <BulbIcon />{hints.pending ? "Revealing…" : hints.hint && hintOpen ? "Hide Hint" : exhausted && question.hasHint ? "No Hints" : "Show Hint"}
                  <span aria-live="polite" aria-atomic="true" className="rounded-full bg-secondary-surface px-2 py-1 tabular-nums text-foreground">
                    {hints.balance ? `${hints.balance.remaining}/${hints.balance.limit}` : "—/10"}<span className="sr-only"> daily hints remaining</span>
                  </span>
                </Button>
                {!question.hasHint ? <p className="mt-2 text-xs text-muted">No hint available for this question.</p>
                  : exhausted && hints.balance ? <p className="mt-2 text-xs text-muted">Resets {new Date(hints.balance.resetAt).toLocaleString(undefined, { timeZone: hints.balance.timezone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ({hints.balance.timezone}).</p>
                  : result && !hints.hint ? <p className="mt-2 text-xs text-muted">Hints are available before answering.</p> : null}
                {hints.offline && <button type="button" onClick={hints.refresh} className={`block min-h-11 text-xs text-muted ${reviewFocus}`}>Refresh hint balance</button>}
                {hints.error && <p role="alert" className="mt-2 max-w-sm text-sm text-error-text">{hints.error}</p>}
              </div>
              <Button ref={primaryRef} type={result ? "button" : "submit"} onClick={result ? next : undefined}
                disabled={result ? busy : !canSubmit}
                className={`${reviewAction} ${reviewSpacing.primary} ${reviewSpacing.sessionPrimary} rounded-full`}>
                {busy ? <span role="status" className="inline-flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />{result ? "Finishing…" : "Checking…"}</span>
                  : result ? `${isLast ? "Finish Round" : "Next Question"}${countdown !== null ? ` (${countdown})` : ""}`
                  : retryBody ? "Retry Answer" : question.type.includes("identification") ? "Submit Answer" : "Check Answer"}
                {!busy && <span aria-hidden="true">→</span>}
              </Button>
            </div>
          </form>
          </section></ScrollReveal>
      <ScrollReveal preset="card" revealOnFocus><details className={reviewCard}>
        <summary className={`group flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-base font-semibold [&::-webkit-details-marker]:hidden ${reviewFocus}`}>
          Session details <ChevronDown aria-hidden="true" className="size-5 text-muted motion-safe:transition-transform group-open:rotate-180" />
        </summary>
        <div className={`grid min-w-0 border-t border-border ${reviewSpacing.heading} ${reviewSpacing.insetTop} ${reviewSpacing.groups} @[42rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
          <ProgressPanel answered={answeredCount} correct={correctCount} incorrect={incorrectCount} mastered={masteredCount} cards={cardTotal} />
          <section aria-labelledby="next-up-title" data-testid="adaptive-quiz-card" className="min-w-0">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <h2 id="next-up-title" className="text-sm font-bold text-foreground">{upcoming.length ? "Next Up" : !result ? "Final Question" : pendingMasteryCards.length ? "Next Round" : "Ready to Finish"}</h2>
              {upcoming.length > 0 && <span className="shrink-0 text-xs font-semibold text-muted tabular-nums">{upcoming.length} remaining</span>}
              {!upcoming.length && result && activeRoundAnswered && pendingMasteryCards.length > 0 && <span className="shrink-0 text-xs font-semibold text-muted tabular-nums">{pendingMasteryCards.length} {pendingMasteryCards.length === 1 ? "card" : "cards"} pending</span>}
            </div>
            {upcoming.length > 0 ? <ul className="mt-4 flex flex-col divide-y divide-border ">{upcoming.map((q) => <li key={q.index} className="grid min-h-16 min-w-0 grid-cols-[1.5rem_2rem_minmax(0,1fr)] items-center gap-3 py-3 lg:flex-1">
              <span className="size-6 shrink-0 whitespace-nowrap text-right text-xs font-semibold text-muted tabular-nums">{q.index - currentRoundStartIndex + 1}.</span>
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary-surface text-primary"><TypeIcon type={q.type} className="size-4" /></span>
              <span className="min-w-0"><span className="block break-words text-xs font-medium text-foreground">{questionTypeLabel(q.type)}</span><span className="mt-1 block break-words text-xs leading-4 text-muted">{q.prompt}</span></span>
            </li>)}</ul>
              : !result ? <div className="flex min-w-0 flex-1 flex-col justify-center py-5 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-secondary-surface text-primary"><Sparkles className="h-6 w-6" aria-hidden="true" /></span>
                <p className="mt-3 text-base font-bold text-foreground">One last question!</p>
                <p className="mt-1 text-sm text-muted">Give this one your best shot.</p>
                <p className="mt-3 text-xs leading-5 text-muted">Your saved answer determines what happens next.</p>
              </div>
              : activeRoundAnswered && pendingMasteryCards.length > 0 ? <div className="mt-4 flex min-w-0 flex-1 flex-col">
                <p className="text-base font-bold text-foreground">Almost there!</p>
                <p className="mt-1 text-xs leading-5 text-muted">Cards need {target} consecutive correct answers to reach mastery. The server confirms the next round when you continue.</p>
                <ul className="mt-4 space-y-3">
                  {pendingMasteryCards.slice(0, 5).map((cardIndex) => {
                    const streak = Math.min(mastery[cardIndex] ?? 0, target);
                    return <li key={cardIndex} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-background px-3 py-2.5"><span className="text-xs font-semibold text-foreground">Card {cardIndex + 1}</span><span className="flex shrink-0 items-center gap-2"><span className="inline-flex items-center gap-1" aria-label={`${streak} of ${target} consecutive correct answers`}>
                      {Array.from({ length: target }, (_, dot) => <span key={dot} className={`h-2.5 w-2.5 rounded-full ${dot < streak ? "bg-primary" : "bg-border"}`} aria-hidden="true" />)}
                    </span><span className="text-xs font-semibold text-muted tabular-nums">{streak}/{target}</span></span></li>;
                  })}
                </ul>
                {pendingMasteryCards.length > 5 && <p className="mt-2 text-xs text-muted">{pendingMasteryCards.length - 5} more cards need practice.</p>}
              </div>
              : activeRoundAnswered ? <div className="flex min-w-0 flex-1 flex-col items-center justify-center py-4 text-center">
                <Mascot state="complete" size="sm" />
                <p className="mt-3 text-base font-bold text-foreground">Look how far you&apos;ve come!</p>
                <p className="mt-1 text-xs font-semibold text-primary tabular-nums">{masteredCount}/{cardTotal} cards mastered</p>
                <p className="mt-2 max-w-xs text-xs leading-5 text-muted">You&apos;ve reached the mastery target for every applicable card in this review mode. Amazing work! The server confirms completion when you continue.</p>
              </div>
              : <p className="mt-4 text-xs leading-5 text-muted">Your saved answers are being checked against the mastery target.</p>}
          </section>
        </div>
      </details></ScrollReveal>
      <Modal presentation="editorial" open={exitConfirm} onClose={() => setExitConfirm(false)} action="confirmation" title="Leave this quiz?" description="Your submitted answers are saved." footer={<><button type="button" onClick={() => setExitConfirm(false)} className={modalCancelClass}>Keep Learning</button><button type="button" onClick={() => router.push(exitDestination)} className={modalPrimaryClass}>Exit Quiz</button></>}><p className="text-sm leading-6 text-muted">Your current unsubmitted answer will be lost. You can resume this quiz later from Continue Learning.</p></Modal>
    </ReviewFrame>;
}
