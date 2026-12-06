/**
 * Next review date for a quiz answer.
 *
 * The existing project stores `nextReviewAt` on every ReviewRecord but has no
 * scheduling function yet (nothing in the Dashboard, Review overview, or
 * subject pages computes one). This is the minimal rule needed to satisfy the
 * required field; it is NOT a spaced-repetition algorithm. Replace this one
 * function if/when a real scheduler is added.
 */
const CORRECT_DELAY_MS = 24 * 60 * 60 * 1000; // 1 day
const WRONG_DELAY_MS = 10 * 60 * 1000; // 10 minutes

/** A missing schedule remains due, matching due-review eligibility for legacy records. */
export function isReviewDue(nextReviewAt: Date | string | null | undefined, now: Date): boolean {
  if (nextReviewAt == null) return true;
  const timestamp = new Date(nextReviewAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now.getTime();
}

export type DueReviewCategory = "new" | "scheduled" | "practice" | "unclassified";
export type LatestReviewSchedule = { nextReviewAt?: Date | string | null; result?: string | null };

export function classifyReviewSchedule(record: LatestReviewSchedule | undefined, now: Date): DueReviewCategory | "later" | "invalid" {
  if (!record) return "new";
  const { nextReviewAt, result } = record;
  if (nextReviewAt == null) return "unclassified";
  if (!Number.isFinite(new Date(nextReviewAt).getTime())) return "invalid";
  if (!isReviewDue(nextReviewAt, now)) return "later";
  return result === "correct" ? "scheduled" : result === "wrong" ? "practice" : "unclassified";
}

export function computeNextReviewAt(result: "correct" | "wrong", now: Date): Date {
  return new Date(now.getTime() + (result === "correct" ? CORRECT_DELAY_MS : WRONG_DELAY_MS));
}
