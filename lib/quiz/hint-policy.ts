import { getStudyDayWindow, normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import { checkExplanation, checkSupport, type ExplanationMode } from "@/lib/subjects/learning-support";

export const HINT_LIMIT = 10;
export type HintPeriod = { day: string; timezone: string; resetAt: Date; used: number };
export type HintBalance = Omit<HintPeriod, "used" | "resetAt"> & { resetAt: string; remaining: number; limit: number; serverTime: string };

export function hintPeriod(previous: HintPeriod | null | undefined, zone: string | undefined, now: Date): HintPeriod {
  if (previous && now < previous.resetAt) return previous;
  const timezone = normalizeStudyTimezone(zone);
  const day = studyDayKey(now, timezone);
  let resetAt = getStudyDayWindow(day, timezone).end;
  // A timezone switch must not manufacture a short second day after the old reset.
  if (previous && previous.timezone !== timezone && resetAt.getTime() - previous.resetAt.getTime() < 23 * 3600000) {
    resetAt = getStudyDayWindow(studyDayKey(resetAt, timezone), timezone).end;
  }
  return { day, timezone, resetAt, used: 0 };
}

export function hintBalance(period: HintPeriod, now: Date): HintBalance {
  return { day: period.day, timezone: period.timezone, resetAt: period.resetAt.toISOString(),
    serverTime: now.toISOString(), limit: HINT_LIMIT, remaining: HINT_LIMIT - period.used };
}

export type HintAttempt = {
  prompt: string; expectedAnswer: string; expectedItems?: string[] | null;
  hint?: string | null; gradedExplanation?: string | null; explanation?: string | null; explanationMode?: ExplanationMode | null; hintRevealed?: boolean | null;
  statement?: string | null; options?: string[]; answered?: boolean | null;
};

export function safeAttemptSupport(q: HintAttempt) {
  const explanation = checkExplanation(q.gradedExplanation ?? q.explanation).value;
  const { safe } = checkSupport({
    hint: q.hint, explanation, explanationMode: q.explanationMode ?? undefined,
  }, {
    question: q.prompt, answer: q.expectedItems?.length ? q.expectedItems.join("\n") : q.expectedAnswer,
    flashcardType: q.expectedItems?.length ? "items" : "standard", statement: q.statement,
  });
  return { hint: safe.hint, explanation, explanationMode: safe.explanationMode ?? (explanation ? "after-answer" as const : undefined) };
}

export function publicSupport(q: HintAttempt, current: boolean) {
  const { hint, explanation, explanationMode } = safeAttemptSupport(q);
  const unlocked = !q.answered;
  return {
    hasHint: unlocked && Boolean(hint),
    hint: unlocked && current && q.hintRevealed ? hint ?? null : null,
    ...(unlocked && explanationMode === "guided" && explanation && { explanation }),
  };
}

export function hintDecision(q: HintAttempt | undefined, current: boolean, period: HintPeriod) {
  if (!q || !current || q.answered) {
    return { error: "Only the current unanswered question can use a hint.", status: 409 } as const;
  }
  const hint = safeAttemptSupport(q).hint;
  if (!hint) return { error: "No hint is available for this question.", status: 404 } as const;
  if (q.hintRevealed) return { hint, charge: false } as const;

  if (period.used >= HINT_LIMIT) return { error: "Your daily hints are used up.", status: 429 } as const;
  return { hint, charge: true } as const;
}
