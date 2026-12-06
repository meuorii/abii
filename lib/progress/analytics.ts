import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { addCalendarDays, getStudyDayWindow, normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import { recordAchievementEvent } from "@/lib/badges/repository";
import { connectToDatabase } from "@/lib/mongodb";
import { AchievementEvent } from "@/models/AchievementEvent";
import { QuizSession } from "@/models/QuizSession";
import { ReviewRecord } from "@/models/ReviewRecord";
import { User } from "@/models/User";
import { measureServerOperation } from "@/lib/performance/server-timing";
import { studyCalendarNavigationBounds, studyCalendarRange, summarizeStudyCalendar, type StudyCalendarData } from "./study-calendar";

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

const COMPLETION_KEY_PREFIX = "quiz-completed:";
const completionKeyPattern = /^quiz-completed:([a-f\d]{24})$/i;

function sessionIdFromCompletionKey(key: string) {
  const match = completionKeyPattern.exec(key);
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

export function completionEventsById(events: readonly CompletionEvent[]) {
  const byId = new Map<string, CompletionEvent>();
  for (const event of events) {
    const id = completionId(event);
    if (id) byId.set(id, event);
  }
  return byId;
}

export function mergeCompletions(events: Map<string, CompletionEvent>, sessions: readonly CompletedSession[]) {
  const sessionById = new Map(sessions.map((session) => [String(session._id).toLowerCase(), session]));
  const completed = new Map<string, SessionSummary>();
  for (const [id, event] of events) {
    const summary = summarizeEvent(event, sessionById.get(id));
    if (summary) completed.set(id, summary);
  }
  for (const session of sessions) {
    const summary = summarizeSession(session);
    if (summary && !completed.has(summary.id.toLowerCase())) completed.set(summary.id.toLowerCase(), summary);
  }
  return completed;
}

export function completionActivity(sessions: Iterable<SessionSummary>, start: Date, end: Date, timezone: string) {
  const counts = new Map<string, number>();
  for (const { activityDate } of sessions) {
    if (!activityDate || activityDate < start || activityDate >= end) continue;
    const date = studyDayKey(activityDate, timezone);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return counts;
}

export function completionOwnerFilters(owner: Types.ObjectId, erasedAt: unknown) {
  const visibleAfter = validDate(erasedAt) ? erasedAt : null;
  return {
    events: { userId: owner, kind: "quiz-completed", ...(visibleAfter ? { sessionStartedAt: { $gt: visibleAfter } } : {}) },
    sessions: { userId: owner, status: "completed", ...(visibleAfter ? { createdAt: { $gt: visibleAfter } } : {}) },
  };
}

/** Resolve event/session identity before date filtering, so an authoritative
 * event outside the visible window still suppresses its retained session copy. */
export function studyCalendarCompletionPipeline(owner: Types.ObjectId, erasedAt: unknown, timezone: string, now: Date): PipelineStage[] {
  const { events, sessions } = completionOwnerFilters(owner, erasedAt);
  return [
    { $match: {
      ...events,
      idempotencyKey: completionKeyPattern,
      $expr: { $and: [
        { $eq: [{ $type: "$idempotencyKey" }, "string"] },
        { $eq: [{ $type: "$occurredAt" }, "date"] },
      ] },
    } },
    { $project: {
      completionId: { $toLower: { $substrBytes: ["$idempotencyKey", COMPLETION_KEY_PREFIX.length, 24] } },
      claimedId: { $toLower: { $convert: { input: "$sessionId", to: "string", onNull: "", onError: "invalid" } } },
      date: "$occurredAt", priority: { $literal: 1 },
    } },
    { $match: { $expr: { $or: [{ $eq: ["$claimedId", ""] }, { $eq: ["$claimedId", "$completionId"] }] } } },
    { $unionWith: { coll: QuizSession.collection.name, pipeline: [
      { $match: { ...sessions, $expr: { $eq: [{ $type: "$completedAt" }, "date"] } } },
      { $project: { completionId: { $toString: "$_id" }, date: "$completedAt", priority: { $literal: 0 } } },
    ] } },
    { $group: { _id: "$completionId", date: { $top: { sortBy: { priority: -1, date: -1, _id: -1 }, output: "$date" } } } },
    { $match: { date: { $lte: now } } },
    { $group: { _id: { $dateToString: { date: "$date", format: "%Y-%m-%d", timezone } }, count: { $sum: 1 } } },
    { $project: { _id: 0, date: "$_id", count: 1 } },
  ];
}

/** Return a bounded window and summarize all retained activity from the same day buckets. */
export async function loadStudyCalendar(userId: Types.ObjectId, requestedMonth?: string, now = new Date()): Promise<StudyCalendarData> {
  await connectToDatabase();
  const account = await User.findById(userId).select("createdAt settings.studyTimezone +studyHistoryClearedAt").lean();
  if (!account) throw new Error("Study calendar account unavailable");
  const timezone = normalizeStudyTimezone(account.settings?.studyTimezone);
  const today = studyDayKey(now, timezone);
  const createdAt = validDate(account.createdAt) ? account.createdAt : userId.getTimestamp();
  const clearedAt = account.studyHistoryClearedAt;
  const { earliestMonth, latestMonth } = studyCalendarNavigationBounds(createdAt, today, timezone);
  const month = requestedMonth ?? latestMonth;
  const range = studyCalendarRange(month, earliestMonth, today);
  const days = await AchievementEvent.aggregate<ReviewActivityRow>(studyCalendarCompletionPipeline(userId, clearedAt, timezone, now)).allowDiskUse(true);
  return { month, ...range, timezone, today, earliestMonth, ...summarizeStudyCalendar(days, range, today) };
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
  const filters = completionOwnerFilters(owner, account?.studyHistoryClearedAt);
  const [events, sessions] = await Promise.all([
    measureServerOperation("progress durable completion events query", () => AchievementEvent.find(filters.events)
      .select("idempotencyKey sessionId sessionStartedAt occurredAt subjectName quizType answeredCount correctCount originalQuestionCount firstAttemptCorrectCount")
      .lean(), { database: true }),
    measureServerOperation("progress retained completed sessions query", () => QuizSession.find(filters.sessions)
      .select("_id subjectName type status questions.answered questions.correct questions.round completedAt createdAt")
      .lean(), { database: true }),
  ]);
  const eventById = completionEventsById(events as unknown as CompletionEvent[]);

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

  const completed = mergeCompletions(eventById, sessions as unknown as CompletedSession[]);
  const sessionActivity = completionActivity(completed.values(), start, end, timezone);
  const ordered = [...completed.values()].sort((a, b) => b.date.getTime() - a.date.getTime() || a.id.localeCompare(b.id));
  return {
    sessionCount: ordered.length,
    sessionActivity: [...sessionActivity].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date)),
    recentSessions: ordered.slice(0, 5),
  };
}
