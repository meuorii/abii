import "server-only";
import { Types } from "mongoose";
import { addCalendarDays, getStudyDayWindow, normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import { recordAchievementEvent } from "@/lib/badges/repository";
import { connectToDatabase } from "@/lib/mongodb";
import { AchievementEvent } from "@/models/AchievementEvent";
import { QuizSession } from "@/models/QuizSession";
import { ReviewRecord } from "@/models/ReviewRecord";
import { User } from "@/models/User";
import { measureServerOperation } from "@/lib/performance/server-timing";

type ReviewActivityRow = { date: string; count: number };
type CompletionEvent = {
  idempotencyKey: string;
  sessionId?: Types.ObjectId;
  sessionStartedAt?: Date;
  occurredAt: Date;
  subjectName?: string;
  quizType?: string;
  answeredCount?: number;
  correctCount?: number;
  originalQuestionCount?: number;
  firstAttemptCorrectCount?: number;
  scorePercent?: number;
};
type CompletedSession = {
  _id: Types.ObjectId;
  subjectId?: Types.ObjectId | null;
  subjectName?: string;
  type?: string;
  status: string;
  questions?: Array<{ answered?: boolean; correct?: boolean; round?: number }>;
  completedAt?: Date;
  createdAt?: Date;
};
type SessionSummary = {
  id: string;
  subject: string;
  quizType: string;
  date: Date;
  activityDate?: Date;
  answered: number;
  correct: number;
};

export type ProgressSessionAnalytics = {
  sessionCount: number;
  sessionActivity: ReviewActivityRow[];
  recentSessions: SessionSummary[];
};

function validDate(value: unknown): value is Date {
  return value instanceof Date && Number.isFinite(value.getTime());
}

function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100_000;
}

function sessionIdFromCompletionKey(key: string) {
  const match = /^quiz-completed:([a-f\d]{24})$/i.exec(key);
  return match?.[1].toLowerCase() ?? null;
}

function completionId(event: CompletionEvent) {
  const keyId = sessionIdFromCompletionKey(event.idempotencyKey);
  if (!keyId || (event.sessionId && String(event.sessionId).toLowerCase() !== keyId)) return null;
  return keyId;
}

function summarizeSession(session: CompletedSession): SessionSummary | null {
  const date = validDate(session.completedAt) ? session.completedAt : session.createdAt;
  if (!Types.ObjectId.isValid(session._id) || !validDate(date)) return null;
  const questions = Array.isArray(session.questions) ? session.questions : [];
  const answered = questions.filter((question) => question?.answered === true);
  return {
    id: String(session._id),
    subject: session.subjectName?.trim() || "Study session",
    quizType: session.type ?? "unknown",
    date,
    ...(validDate(session.completedAt) ? { activityDate: session.completedAt } : {}),
    answered: answered.length,
    correct: answered.filter((question) => question.correct === true).length,
  };
}

function summarizeEvent(event: CompletionEvent, session?: CompletedSession): SessionSummary | null {
  const id = completionId(event);
  if (!id) return null;
  const savedSession = session ? summarizeSession(session) : null;
  const date = validDate(event.occurredAt) ? event.occurredAt : savedSession?.date;
  if (!validDate(date)) return null;

  const eventHasCounts = validCount(event.answeredCount) && validCount(event.correctCount) && event.correctCount <= event.answeredCount;
  const legacyScoreIsValid = validCount(event.originalQuestionCount) && validCount(event.firstAttemptCorrectCount) && event.firstAttemptCorrectCount <= event.originalQuestionCount;
  return {
    id,
    subject: event.subjectName?.trim() || savedSession?.subject || "Study session",
    quizType: event.quizType || savedSession?.quizType || "unknown",
    date,
    activityDate: validDate(event.occurredAt) ? event.occurredAt : savedSession?.activityDate,
    answered: eventHasCounts ? event.answeredCount! : savedSession?.answered ?? (legacyScoreIsValid ? event.originalQuestionCount! : 0),
    correct: eventHasCounts ? event.correctCount! : savedSession?.correct ?? (legacyScoreIsValid ? event.firstAttemptCorrectCount! : 0),
  };
}

function eventNeedsSessionBackfill(event: CompletionEvent | undefined, session: CompletedSession) {
  return validDate(session.completedAt) && (!event || !event.sessionId || !event.sessionStartedAt || !event.subjectName || !event.quizType || !validCount(event.answeredCount) || !validCount(event.correctCount));
}

/** Fetches only the 90-day review buckets for the account's current cards. */
export async function loadProgressReviewActivity(
  userId: Types.ObjectId | string,
  currentCardIds: readonly string[],
  studyTimezone: string,
  todayKey: string,
): Promise<ReviewActivityRow[]> {
  await connectToDatabase();
  const owner = typeof userId === "string" ? new Types.ObjectId(userId) : userId;
  const timezone = normalizeStudyTimezone(studyTimezone);
  const start = getStudyDayWindow(addCalendarDays(todayKey, -89), timezone).start;
  const end = getStudyDayWindow(addCalendarDays(todayKey, 1), timezone).start;
  const reviewFilter = {
    userId: owner,
    flashcardId: { $in: currentCardIds.map((id) => new Types.ObjectId(id)) },
    reviewedAt: { $gte: start, $lt: end },
  };

  if (!currentCardIds.length) return [];
  return measureServerOperation("progress 90-day review activity aggregation", () => ReviewRecord.aggregate<ReviewActivityRow>([
    { $match: reviewFilter },
    { $group: { _id: { $dateToString: { date: "$reviewedAt", format: "%Y-%m-%d", timezone } }, count: { $sum: 1 } } },
    { $project: { _id: 0, date: "$_id", count: 1 } },
    { $sort: { date: 1 } },
  ]), { database: true });
}

/** Uses durable completion events and repairs missing events from still-retained completed sessions. */
export async function loadProgressSessionAnalytics(
  userId: Types.ObjectId | string,
  studyTimezone: string,
  todayKey: string,
): Promise<ProgressSessionAnalytics> {
  await connectToDatabase();
  const owner = typeof userId === "string" ? new Types.ObjectId(userId) : userId;
  const timezone = normalizeStudyTimezone(studyTimezone);
  const start = getStudyDayWindow(addCalendarDays(todayKey, -89), timezone).start;
  const end = getStudyDayWindow(addCalendarDays(todayKey, 1), timezone).start;
  const account = await User.findById(owner).select("+studyHistoryClearedAt").lean();
  const erasedAt = account?.studyHistoryClearedAt;
  const visibleAfter = validDate(erasedAt) ? erasedAt : null;
  const [events, sessions] = await Promise.all([
    measureServerOperation("progress durable completion events query", () => AchievementEvent.find({ userId: owner, kind: "quiz-completed", ...(visibleAfter ? { sessionStartedAt: { $gt: visibleAfter } } : {}) })
      .select("idempotencyKey sessionId sessionStartedAt occurredAt subjectName quizType answeredCount correctCount originalQuestionCount firstAttemptCorrectCount")
      .lean(), { database: true }),
    measureServerOperation("progress retained completed sessions query", () => QuizSession.find({ userId: owner, status: "completed", ...(visibleAfter ? { createdAt: { $gt: visibleAfter } } : {}) })
      .select("_id subjectName type status questions.answered questions.correct questions.round completedAt createdAt")
      .lean(), { database: true }),
  ]);
  const sessionById = new Map(sessions.map((session) => [String(session._id).toLowerCase(), session as unknown as CompletedSession]));
  const eventById = new Map<string, CompletionEvent>();
  for (const event of events as unknown as CompletionEvent[]) {
    const id = completionId(event);
    if (id) eventById.set(id, event);
  }

  // A completion event is idempotent by user and session. This repairs an interrupted
  // write while the 24-hour session copy is still retained, without counting twice.
  await Promise.all(sessions.map(async (value) => {
    const session = value as unknown as CompletedSession;
    const summary = summarizeSession(session);
    const id = String(session._id).toLowerCase();
    if (!summary || !eventNeedsSessionBackfill(eventById.get(id), session)) return;
    const original = (session.questions ?? []).filter((question) => (question.round ?? 1) === 1);
    const firstAttemptCorrectCount = original.filter((question) => question.answered === true && question.correct === true).length;
    const scorePercent = original.length ? (firstAttemptCorrectCount / original.length) * 100 : 0;
    try {
      const existing = eventById.get(id);
      const recovered = await recordAchievementEvent(String(owner), {
        idempotencyKey: `quiz-completed:${id}`,
        kind: "quiz-completed",
        occurredAt: validDate(existing?.occurredAt) ? existing.occurredAt : summary.date,
        dayKey: studyDayKey(validDate(existing?.occurredAt) ? existing.occurredAt : summary.date, timezone),
        ...(session.subjectId ? { subjectId: String(session.subjectId) } : {}),
        sessionId: id,
        ...(validDate(session.createdAt) ? { sessionStartedAt: session.createdAt } : {}),
        subjectName: existing?.subjectName ?? summary.subject,
        quizType: (existing?.quizType ?? summary.quizType) as "multiple-choice" | "identification" | "true-false" | "random",
        answeredCount: validCount(existing?.answeredCount) ? existing.answeredCount : summary.answered,
        correctCount: validCount(existing?.correctCount) ? existing.correctCount : summary.correct,
        originalQuestionCount: validCount(existing?.originalQuestionCount) ? existing.originalQuestionCount : original.length,
        firstAttemptCorrectCount: validCount(existing?.firstAttemptCorrectCount) ? existing.firstAttemptCorrectCount : firstAttemptCorrectCount,
        scorePercent: typeof existing?.originalQuestionCount === "number" && typeof existing.firstAttemptCorrectCount === "number" ? existing.scorePercent : scorePercent,
      });
      if (recovered) eventById.set(id, recovered as unknown as CompletionEvent);
    } catch (error) {
      // Progress can still use the retained session; a later visit can retry this repair.
      console.error("Completed study history is using its retained session while durable recovery retries.", error);
    }
  }));

  const completed = new Map<string, SessionSummary>();
  for (const event of eventById.values()) {
    const id = completionId(event);
    if (!id) continue;
    const summary = summarizeEvent(event, sessionById.get(id));
    if (summary) completed.set(id, summary);
  }
  for (const value of sessions) {
    const session = value as unknown as CompletedSession;
    const summary = summarizeSession(session);
    if (summary && !completed.has(summary.id.toLowerCase())) completed.set(summary.id.toLowerCase(), summary);
  }

  const sessionActivity = new Map<string, number>();
  for (const session of completed.values()) {
    if (!session.activityDate || session.activityDate < start || session.activityDate >= end) continue;
    const date = studyDayKey(session.activityDate, timezone);
    sessionActivity.set(date, (sessionActivity.get(date) ?? 0) + 1);
  }
  const ordered = [...completed.values()].sort((a, b) => b.date.getTime() - a.date.getTime() || a.id.localeCompare(b.id));
  return {
    sessionCount: ordered.length,
    sessionActivity: [...sessionActivity].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date)),
    recentSessions: ordered.slice(0, 5),
  };
}
