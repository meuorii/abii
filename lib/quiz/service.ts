import "server-only";
import { isValidObjectId, Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Flashcard } from "@/models/Flashcard";
import { QuizSession } from "@/models/QuizSession";
import { ReviewRecord } from "@/models/ReviewRecord";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { buildQuestionForCard, buildQuestions, eligibleTypes, isEligible, shuffle, isUsableCard, prepareCard, type PreparedCard } from "./builder";
import { ACTIVE_SESSION_INACTIVITY_DAYS, ENUM_MAX_ITEMS, ENUM_ORDER_MATTERS, MASTERY_STREAK, MAX_ENUM_ITEM_LENGTH, MAX_TYPED_ANSWER_LENGTH, SESSION_TTL_HOURS } from "./config";
import { normalizeText, sanitizeTyped } from "./normalize";
import { computeNextReviewAt, isReviewDue } from "./schedule";
import { loadLatestReviewSchedules } from "./review-schedules";
import { publicSupport } from "./hint-policy";
import { checkExplanation, type ExplanationMode } from "@/lib/subjects/learning-support";
import { learningStatus } from "./learning-status";
import { currentRoundProgress } from "./resume-state";
import { priorMistakeState, prioritizePending } from "./round-priority";
import { recordAchievementEvent } from "@/lib/badges/repository";
import { normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import { User } from "@/models/User";
import { measureServerOperation, measureSyncServerOperation } from "@/lib/performance/server-timing";
import {
  ALL_SUBJECTS,
  QUIZ_MODES,
  emptyTypeProgress,
  isQuizMode,
  type PublicQuestion,
  type PublicSession,
  type QuestionResult,
  type QuizMode,
  type ReviewScope,
  type QuizSummary,
  type ActiveQuizSummary,
  type QuizType,
  type MasteryStats,
  type TypeProgress,
} from "./types";

type StoredQuestionDoc = {
  learningStatus?: PublicQuestion["learningStatus"];
  type?: QuizType | null;
  expectedItems?: string[] | null;
  userAnswers?: string[] | null;
  flashcardId: Types.ObjectId;
  prompt: string;
  hint?: string | null;
  gradedExplanation?: string | null;
  explanationMode?: ExplanationMode | null;
  explanation?: string | null;
  hintRevealed?: boolean;
  options?: string[];
  correctIndex?: number;
  statement?: string | null;
  truth?: boolean | null;
  expectedAnswer: string;
  round?: number;
  origin?: number;
  answered?: boolean;
  reviewRecordPending?: boolean;
  achievementSubjectId?: Types.ObjectId | null;
  achievementDayKey?: string | null;
  correct?: boolean | null;
  selectedIndex?: number | null;
  userAnswer?: string | null;
  answeredAt?: Date | null;
};

type SessionDoc = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  subjectId?: Types.ObjectId | null;
  subjectName: string;
  scope?: ReviewScope;
  reviewFilter?: "all" | "due";
  topicId?: Types.ObjectId | null;
  topicName?: string | null;
  type: QuizMode;
  status: "active" | "completed";
  questions: StoredQuestionDoc[];
  completedAt?: Date | null;
  resumedAt?: Date | null;
  expiresAt?: Date;
  lastActivityAt?: Date;
  createdAt?: Date;
};

const activeExpiry = (now = new Date()) => new Date(now.getTime() + ACTIVE_SESSION_INACTIVITY_DAYS * 86_400_000);
/** Compact metadata only; no question text, submitted responses, or answer keys. */
export async function listActiveSessions(userId: Types.ObjectId | string): Promise<ActiveQuizSummary[]> {
  await connectToDatabase();
  const now = new Date();
  const sessions = await QuizSession.find({ userId, status: "active", expiresAt: { $gt: now }, "questions.0.prompt": { $type: "string" } })
    .select("_id scope subjectId subjectName topicName type questions.round questions.answered createdAt updatedAt lastActivityAt expiresAt")
    .sort({ lastActivityAt: -1, updatedAt: -1 }).lean();
  return sessions.map((session) => {
    const questions = session.questions ?? [];
    const { currentRound, answeredCount, totalQuestions, progress, readyToFinish } = currentRoundProgress(questions);
    return { id: String(session._id), scope: session.scope ?? (session.subjectId ? "subject" : "all"), subjectName: session.subjectName,
      topicName: session.topicName ?? null, type: session.type as QuizMode, status: "active", answeredCount, totalQuestions, progress, currentRound,
      readyToFinish,
      lastActivityAt: (session.lastActivityAt ?? session.updatedAt ?? session.createdAt).toISOString(), expiresAt: session.expiresAt.toISOString() };
  });
}

export async function resumeSession(userId: Types.ObjectId | string, sessionId: string) {
  if (!isValidObjectId(sessionId)) return fail(404, "This quiz session has expired or could not be found.");
  await connectToDatabase();
  const now = new Date();
  const candidate = await measureServerOperation("quiz resume lookup", () => QuizSession.findOne({ _id: sessionId, userId, status: "active", expiresAt: { $gt: now }, "questions.0.prompt": { $type: "string" } }).select("questions.answered").lean(), { database: true });
  const resumedAfterProgress = Boolean(candidate?.questions?.some((question) => question.answered));
  const update: Record<string, unknown> = { $set: { lastActivityAt: now, expiresAt: activeExpiry(now) } };
  if (resumedAfterProgress) update.$min = { resumedAt: now };
  const session = await measureServerOperation("quiz resume update", () => QuizSession.findOneAndUpdate({ _id: sessionId, userId, status: "active", expiresAt: { $gt: now }, "questions.0.prompt": { $type: "string" } }, update, { new: true }).select("_id expiresAt lastActivityAt resumedAt").lean(), { database: true });
  if (!session) return fail(404, "This quiz session has expired or could not be found.");
  return { ok: true as const, id: String(session._id), expiresAt: session.expiresAt, lastActivityAt: session.lastActivityAt };
}

export async function discardSession(userId: Types.ObjectId | string, sessionId: string) {
  if (!isValidObjectId(sessionId)) return fail(404, "This active quiz could not be found.");
  await connectToDatabase();
  const result = await measureServerOperation("quiz discard update", () => QuizSession.deleteOne({ _id: sessionId, userId, status: "active" }), { database: true });
  return result.deletedCount ? { ok: true as const } : fail(404, "This active quiz could not be found.");
}

/** The individual type of a stored question (sessions created before Mixed mode have no per-question type). */
function questionType(q: StoredQuestionDoc, session: SessionDoc): QuizType {
  if (q.type) return q.type;
  return session.type === "random" ? "identification" : session.type;
}

/** Grades an enumeration answer. Partial lists are incorrect. */
function gradeEnumeration(expected: string[], typed: string[]) {
  if (ENUM_ORDER_MATTERS) {
    const itemCorrect = typed.map((t, i) => i < expected.length && normalizeText(t) === normalizeText(expected[i]));
    return {
      correct: typed.length === expected.length && itemCorrect.every(Boolean),
      itemCorrect,
      missing: expected.filter((_, i) => !itemCorrect[i] || i >= typed.length),
    };
  }
  const remaining = expected.map((item) => ({ item, key: normalizeText(item) }));
  const itemCorrect = typed.map((t) => {
    const at = remaining.findIndex((r) => r.key === normalizeText(t));
    if (at === -1) return false;
    remaining.splice(at, 1);
    return true;
  });
  return { correct: itemCorrect.every(Boolean) && remaining.length === 0, itemCorrect, missing: remaining.map((r) => r.item) };
}

export type ServiceError = { ok: false; status: number; message: string };
const fail = (status: number, message: string): ServiceError => ({ ok: false, status, message });

/** All of a user's usable cards, prepared for quiz generation. Always scoped to the owner. */
export async function loadUsableCards(userId: Types.ObjectId | string): Promise<PreparedCard[]> {
  const cards = await measureServerOperation("quiz flashcard retrieval", () => Flashcard.find({ userId }).select("_id subjectId topicId flashcardType question answer hint explanation explanationMode choiceMode customDistractors supportedReviewTypes").lean(), { database: true });
  return measureSyncServerOperation("quiz card preparation", () => cards.map(prepareCard).filter(isUsableCard));
}

/** Selects cards whose latest owner-scoped schedule is due at the captured instant. */
export async function getDueCards(userId: Types.ObjectId | string, cards: PreparedCard[], now = new Date()): Promise<PreparedCard[]> {
  if (!cards.length) return [];
  const latest = await loadLatestReviewSchedules(userId, cards.map((card) => new Types.ObjectId(card.id)));
  return cards.filter((card) => isReviewDue(latest.get(card.id)?.nextReviewAt, now));
}

export async function startSession(userId: Types.ObjectId | string, input: { scope?: unknown; subjectId?: unknown; topicId?: unknown; type?: unknown; reviewFilter?: unknown }) {
  if (!input || typeof input !== "object") return fail(400, "Choose a review scope and quiz type.");
  if (!isQuizMode(input.type)) return fail(400, "Choose a valid quiz type.");
  if (input.reviewFilter !== undefined && input.reviewFilter !== "all" && input.reviewFilter !== "due") return fail(400, "Choose a valid review filter.");
  const reviewFilter = input.reviewFilter === "due" ? "due" : "all";
  const now = new Date();
  const type: QuizMode = input.type;
  let scope: ReviewScope;
  if (input.scope !== undefined) {
    if (input.scope !== "all" && input.scope !== "subject" && input.scope !== "topic") return fail(400, "Choose All Subjects, a subject, or a topic.");
    scope = input.scope;
  } else {
    // Compatibility for existing clients using { subjectId: "all" | id, type }.
    if (input.topicId !== undefined) return fail(400, "Choose a review scope when selecting a topic.");
    if (input.subjectId === ALL_SUBJECTS) scope = "all";
    else if (typeof input.subjectId === "string") scope = "subject";
    else return fail(400, "Choose a subject.");
  }
  if (scope === "all" && ((input.subjectId !== undefined && input.subjectId !== ALL_SUBJECTS) || input.topicId !== undefined)) return fail(400, "All Subjects cannot include a subject or topic restriction.");
  if (scope === "subject" && input.topicId !== undefined) return fail(400, "A subject review cannot include a topic restriction.");
  if ((scope === "subject" || scope === "topic") && typeof input.subjectId !== "string") return fail(400, "Choose a subject.");
  if (scope === "topic" && (typeof input.topicId !== "string" || !isValidObjectId(input.topicId))) return fail(400, "Choose a valid topic.");
  await connectToDatabase();
  let subjectId: Types.ObjectId | null = null;
  let subjectName = "All Subjects";
  if (scope !== "all") {
    if (!isValidObjectId(input.subjectId)) return fail(400, "Choose a valid subject.");
    const subject = await measureServerOperation("quiz subject lookup", () => Subject.findOne({ _id: input.subjectId, userId }).select("_id name").lean(), { database: true });
    if (!subject) return fail(404, "This subject could not be found.");
    subjectId = subject._id as Types.ObjectId;
    subjectName = subject.name;
  }
  let topicId: Types.ObjectId | null = null;
  let topicName: string | null = null;
  if (scope === "topic") {
    const topic = await measureServerOperation("quiz topic lookup", () => Topic.findOne({ _id: input.topicId, subjectId, userId }).select("_id name").lean(), { database: true });
    if (!topic) return fail(404, "This topic could not be found in the selected subject.");
    topicId = topic._id as Types.ObjectId;
    topicName = topic.name;
  }
  const usable = await loadUsableCards(userId);
  const scopeCards = scope === "topic"
    ? usable.filter((card) => card.topicId === String(topicId))
    : scope === "subject"
      ? usable.filter((card) => card.subjectId === String(subjectId))
      : usable;
  const schedules = await loadLatestReviewSchedules(userId, scopeCards.map(card => new Types.ObjectId(card.id)))
    .catch(error => {
      if (reviewFilter === "due") throw error;
      return undefined;
    });
  const dueCards = reviewFilter === "due"
    ? scopeCards.filter(card => isReviewDue(schedules?.get(card.id)?.nextReviewAt, now))
    : scopeCards;
  const questions = measureSyncServerOperation("quiz question generation", () => buildQuestions(dueCards, usable, type));
  if (questions.length === 0) {
    return fail(422, reviewFilter === "due" ? "There are no due flashcards eligible for this quiz type and scope. Refresh your review options or choose another mode." : `There are no eligible flashcards for this ${scope} and quiz type.`);
  }

  // Due cards already have a higher-priority classification.
  const reviewed = questions.map(q => String(q.flashcardId)).filter(id => {
    const record = schedules?.get(id);
    return record && !isReviewDue(record.nextReviewAt, now);
  });
  const streaks = reviewed.length ? await computeStreaks(userId, reviewed, type).catch(() => undefined) : undefined;
  const session = await measureServerOperation("quiz session insertion", () => QuizSession.create({
    userId,
    subjectId,
    subjectName,
    scope,
    reviewFilter,
    ...(topicId ? { topicId, topicName } : {}),
    type,
    status: "active",
    questions: questions.map((q, i) => ({
      ...q, flashcardId: new Types.ObjectId(q.flashcardId), round: 1, origin: i, answered: false,
      learningStatus: learningStatus(String(q.flashcardId), schedules, streaks, now),
    })),
    lastActivityAt: new Date(),
    expiresAt: activeExpiry(),
  }), { database: true });
  return { ok: true as const, sessionId: String(session._id), total: questions.length };
}

/** Counts of eligible questions per subject (and for "all") and quiz type, using the same rules as the builder. */
export async function getEligibilityCounts(userId: Types.ObjectId | string, options: { filter?: "all" | "due"; now?: Date } = {}) {
  const rawCards = await measureServerOperation("review eligibility flashcard retrieval", () => Flashcard.find({ userId }).select("_id subjectId topicId flashcardType question answer hint choiceMode customDistractors supportedReviewTypes").lean(), { database: true });
  const cards = measureSyncServerOperation("review eligibility card preparation", () => rawCards.map(prepareCard));
  const usable = cards.filter(isUsableCard);
  const dueCards = await getDueCards(userId, cards, options.now);
  const dueUsable = dueCards.filter(isUsableCard);
  const candidates = options.filter === "due" ? dueUsable : usable;
  const empty = () => Object.fromEntries(QUIZ_MODES.map((t) => [t, 0])) as Record<QuizMode, number>;
  const summarize = (questionCards: PreparedCard[]) => {
    const all = empty();
    const bySubject = new Map<string, Record<QuizMode, number>>();
    const byTopic = new Map<string, Record<QuizMode, number>>();
    for (const card of questionCards) {
      const counts = bySubject.get(card.subjectId) ?? empty();
      const topicCounts = card.topicId ? byTopic.get(card.topicId) ?? empty() : null;
      for (const type of QUIZ_MODES) {
        if (isEligible(card, type, usable)) {
          counts[type] += 1;
          all[type] += 1;
          if (topicCounts) topicCounts[type] += 1;
        }
      }
      bySubject.set(card.subjectId, counts);
      if (card.topicId && topicCounts) byTopic.set(card.topicId, topicCounts);
    }
    return { all, bySubject, byTopic };
  };
  const dueBySubject = new Map<string, number>();
  const dueByTopic = new Map<string, number>();
  for (const card of dueCards) {
    dueBySubject.set(card.subjectId, (dueBySubject.get(card.subjectId) ?? 0) + 1);
    if (card.topicId) dueByTopic.set(card.topicId, (dueByTopic.get(card.topicId) ?? 0) + 1);
  }
  return { ...summarize(candidates), due: summarize(dueUsable), dueCardCount: dueCards.length, dueBySubject, dueByTopic, usableCount: options.filter === "due" ? dueUsable.length : usable.length };
}

function explanationFor(q: StoredQuestionDoc, type: QuizType): string {
  if (type === "true-false") {
    return q.truth
      ? `That statement is true. The flashcard answer is “${q.expectedAnswer}”.`
      : `That statement is false. The correct answer is “${q.expectedAnswer}”.`;
  }
  if (type === "enumeration-identification" || type === "enumeration-multiple-choice") {
    return `The complete list is: ${(q.expectedItems ?? []).join(", ")}.`;
  }
  return `The correct answer is “${q.expectedAnswer}”.`;
}

function resultFor(q: StoredQuestionDoc, session: SessionDoc): QuestionResult {
  const type = questionType(q, session);
  const correct = Boolean(q.correct);
  // Older attempts stored their authored explanation in the private explanation field.
  const gradedExplanation = checkExplanation(q.gradedExplanation ?? q.explanation).value;
  const base: QuestionResult = { correct, correctAnswer: q.expectedAnswer, explanation: explanationFor(q, type),
    ...(gradedExplanation && { gradedExplanation }) };
  if (type === "multiple-choice" || type === "enumeration-multiple-choice") {
    return { ...base, selectedIndex: q.selectedIndex ?? undefined, correctIndex: q.correctIndex ?? undefined };
  }
  if (type === "identification") return { ...base, userAnswer: q.userAnswer ?? undefined };
  if (type === "enumeration-identification") {
    const expected = q.expectedItems ?? [];
    const typed = q.userAnswers ?? [];
    const graded = gradeEnumeration(expected, typed);
    return { ...base, userAnswers: typed, correctItems: expected, itemCorrect: graded.itemCorrect, missingItems: graded.missing };
  }
  return { ...base, selectedTruth: correct ? Boolean(q.truth) : !q.truth };
}

/**
 * Correct-in-a-row streak per flashcard, from saved review records (newest first).
 * A wrong answer ends the streak. Cards with no records have streak 0.
 */
export async function computeStreaks(userId: Types.ObjectId | string, flashcardIds: string[] | undefined, type: QuizMode): Promise<Map<string, number>> {
  await connectToDatabase();
  const filter: Record<string, unknown> = { userId };
  if (flashcardIds) filter.flashcardId = { $in: flashcardIds.filter((id) => isValidObjectId(id)).map((id) => new Types.ObjectId(id)) };
  // Keep streaks independent by question type so a perfect Multiple Choice round
  // cannot accidentally complete Identification or True or False.
  filter.questionType = type;
  const records = await measureServerOperation("streak mastery aggregation", () => ReviewRecord.aggregate<{ _id: Types.ObjectId; results: Array<"correct" | "wrong"> }>([
    { $match: filter },
    { $group: { _id: "$flashcardId", results: { $topN: { n: MASTERY_STREAK, sortBy: { reviewedAt: -1, _id: -1 }, output: "$result" } } } },
  ]), { database: true });
  const streaks = new Map<string, number>();
  for (const record of records) {
    const id = String(record._id);
    let streak = 0;
    for (const result of record.results) {
      if (result !== "correct") break;
      streak += 1;
    }
    if (streak) streaks.set(id, streak);
  }
  return streaks;
}

/**
 * Computes streak mastery once per owned card, then aggregates it by topic,
 * subject, and account. Type applicability uses the exact question builder rules.
 */
type SubjectMasteryOptions = { includeHistory?: boolean; studyTimezone?: string | null; includeCatalog?: boolean; includeReviewDays?: boolean };

async function computeSubjectMastery(userId: Types.ObjectId | string, subjectIds?: Types.ObjectId[], options: SubjectMasteryOptions = {}) {
  await connectToDatabase();
  const scopedSubjectFilter = subjectIds ? { $in: subjectIds } : undefined;
  const [rawCards, subjects, topics] = await Promise.all([
    measureServerOperation("mastery flashcard query", () => Flashcard.find({ userId, ...(scopedSubjectFilter ? { subjectId: scopedSubjectFilter } : {}) }).select("_id subjectId topicId flashcardType question answer hint choiceMode customDistractors supportedReviewTypes").lean(), { database: true }),
    measureServerOperation("mastery subject query", () => Subject.find({ userId, ...(scopedSubjectFilter ? { _id: scopedSubjectFilter } : {}) }).select(options.includeCatalog ? "_id name" : "_id").lean(), { database: true }),
    measureServerOperation("mastery topic query", () => Topic.find({ userId, ...(scopedSubjectFilter ? { subjectId: scopedSubjectFilter } : {}) }).select(options.includeCatalog ? "_id subjectId name" : "_id subjectId").sort(options.includeCatalog ? { subjectId: 1, name: 1 } : {}).lean(), { database: true }),
  ]);
  const cardIds = rawCards.map(card => card._id);
  const includeHistory = options.includeHistory !== false;
  const timezone = normalizeStudyTimezone(options.studyTimezone);
  const reviewFilter = { userId, flashcardId: { $in: cardIds } };
  const [records, precomputedCounts, compactReviewDays] = includeHistory || !cardIds.length
    ? [cardIds.length ? await measureServerOperation("mastery review history query", () => ReviewRecord.find(reviewFilter).select("flashcardId result reviewedAt nextReviewAt questionType").sort({ reviewedAt: -1, _id: -1 }).lean(), { database: true }) : [], new Map<string, { correct: number; incorrect: number }>(), null]
    : await measureServerOperation("compact mastery and study-day aggregation", () => ReviewRecord.aggregate<{
      groups: Array<{ _id: { cardId: Types.ObjectId; mode: QuizMode }; correct: number; incorrect: number; recent: Array<{ _id: Types.ObjectId; result: "correct" | "wrong"; reviewedAt: Date; nextReviewAt: Date; questionType: QuizMode }> }>;
      days: Array<{ day: string }>;
    }>([
        { $match: reviewFilter },
        { $facet: {
          groups: [{ $group: { _id: { cardId: "$flashcardId", mode: "$questionType" }, correct: { $sum: { $cond: [{ $eq: ["$result", "correct"] }, 1, 0] } }, incorrect: { $sum: { $cond: [{ $eq: ["$result", "correct"] }, 0, 1] } }, recent: { $topN: { n: MASTERY_STREAK, sortBy: { reviewedAt: -1, _id: -1 }, output: { _id: "$_id", result: "$result", reviewedAt: "$reviewedAt", nextReviewAt: "$nextReviewAt", questionType: "$questionType" } } } } }],
          ...(options.includeReviewDays !== false && { days: [
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$reviewedAt", timezone } } } },
            { $project: { _id: 0, day: "$_id" } },
          ] }),
        } },
      ]), { database: true }).then(([summary]) => {
      const counts = new Map<string, { correct: number; incorrect: number }>();
      const bounded: Array<{ _id: Types.ObjectId; flashcardId: Types.ObjectId; result: "correct" | "wrong"; reviewedAt: Date; nextReviewAt: Date; questionType: QuizMode }> = [];
      for (const group of summary?.groups ?? []) {
        const cardId = String(group._id.cardId);
        const total = counts.get(cardId) ?? { correct: 0, incorrect: 0 };
        total.correct += group.correct;
        total.incorrect += group.incorrect;
        counts.set(cardId, total);
        for (const record of group.recent) bounded.push({ flashcardId: group._id.cardId, ...record });
      }
      return [bounded, counts, new Set((summary?.days ?? []).map(({ day }) => day))] as const;
    });
  const cards = rawCards.map(prepareCard);
  const usable = cards.filter(isUsableCard);
  const usableIds = new Set(usable.map((card) => card.id));
  const cardById = new Map(cards.map((card) => [card.id, card]));
  const topicParentById = new Map(topics.map((topic) => [String(topic._id), String(topic.subjectId)]));
  const stats = (): MasteryStats => ({ total: 0, usable: 0, reviewed: 0, mastered: 0, completedRequirements: 0, totalRequirements: 0, due: 0, correct: 0, incorrect: 0, progress: 0 });
  const bySubject = new Map<string, MasteryStats>(subjects.map((subject) => [String(subject._id), stats()]));
  const byTopic = new Map<string, MasteryStats>(topics.map((topic) => [String(topic._id), stats()]));
  const byTypeBySubject = new Map<string, TypeProgress>();
  const byTypeByTopic = new Map<string, TypeProgress>();
  const allByType = emptyTypeProgress();
  const overall = stats();
  const latestByCard = new Map<string, (typeof records)[number]>();
  const recordCounts = new Map<string, { correct: number; incorrect: number }>(precomputedCounts);
  const streakByMode = new Map<QuizMode, Map<string, number>>();
  for (const record of records) {
    const id = String(record.flashcardId);
    if (!cardById.has(id)) continue;
    const latest = latestByCard.get(id);
    if (!latest || record.reviewedAt.getTime() > latest.reviewedAt.getTime() || (record.reviewedAt.getTime() === latest.reviewedAt.getTime() && String(record._id) > String(latest._id))) {
      latestByCard.set(id, record);
    }
    if (includeHistory) {
      const totals = recordCounts.get(id) ?? { correct: 0, incorrect: 0 };
      if (record.result === "correct") totals.correct += 1;
      else totals.incorrect += 1;
      recordCounts.set(id, totals);
    }
  }
  for (const mode of QUIZ_MODES) {
    const streaks = new Map<string, number>();
    const ended = new Set<string>();
    for (const record of records) {
      const id = String(record.flashcardId);
      if (!cardById.has(id)) continue;
      if (record.questionType !== mode || ended.has(id)) continue;
      if (record.result === "correct") streaks.set(id, (streaks.get(id) ?? 0) + 1);
      else ended.add(id);
    }
    streakByMode.set(mode, streaks);
  }

  const addStats = (target: MasteryStats, card: PreparedCard, mastered: boolean, completedRequirements: number, totalRequirements: number, latest: (typeof records)[number] | undefined, attempts: { correct: number; incorrect: number }) => {
    target.total += 1;
    if (usableIds.has(card.id)) target.usable += 1;
    if (latest) target.reviewed += 1;
    if (!latest || new Date(latest.nextReviewAt).getTime() <= Date.now()) target.due += 1;
    target.correct += attempts.correct;
    target.incorrect += attempts.incorrect;
    if (mastered) target.mastered += 1;
    target.completedRequirements += completedRequirements;
    target.totalRequirements += totalRequirements;
  };

  for (const card of cards) {
    const latest = latestByCard.get(card.id);
    const attempts = recordCounts.get(card.id) ?? { correct: 0, incorrect: 0 };
    let applicable: QuizMode[] = [];
    let mastered = false;
    let completedRequirements = 0;
    if (usableIds.has(card.id)) {
      applicable = eligibleTypes(card, usable);
      if (applicable.length > 0) {
        applicable.push("random");
        completedRequirements = applicable.filter((mode) => (streakByMode.get(mode)?.get(card.id) ?? 0) >= MASTERY_STREAK).length;
        mastered = completedRequirements === applicable.length;
      }
    }
    const subjectStats = bySubject.get(card.subjectId) ?? stats();
    addStats(subjectStats, card, mastered, completedRequirements, applicable.length, latest, attempts);
    bySubject.set(card.subjectId, subjectStats);
    addStats(overall, card, mastered, completedRequirements, applicable.length, latest, attempts);
    const topicId = card.topicId;
    if (topicId && topicParentById.get(topicId) === card.subjectId) {
      const topicStats = byTopic.get(topicId) ?? stats();
      addStats(topicStats, card, mastered, completedRequirements, applicable.length, latest, attempts);
      byTopic.set(topicId, topicStats);
    }
    if (usableIds.has(card.id)) {
      const subjectTypes = byTypeBySubject.get(card.subjectId) ?? emptyTypeProgress();
      const topicTypes = topicId && topicParentById.get(topicId) === card.subjectId ? byTypeByTopic.get(topicId) ?? emptyTypeProgress() : null;
      for (const mode of applicable) {
        const done = (streakByMode.get(mode)?.get(card.id) ?? 0) >= MASTERY_STREAK;
        subjectTypes[mode].total += 1;
        allByType[mode].total += 1;
        if (topicTypes) topicTypes[mode].total += 1;
        if (done) {
          subjectTypes[mode].done += 1;
          allByType[mode].done += 1;
          if (topicTypes) topicTypes[mode].done += 1;
        }
      }
      byTypeBySubject.set(card.subjectId, subjectTypes);
      if (topicTypes && topicId) byTypeByTopic.set(topicId, topicTypes);
    }
  }
  for (const value of [overall, ...bySubject.values(), ...byTopic.values()]) value.progress = value.totalRequirements ? Math.round((value.completedRequirements / value.totalRequirements) * 100) : 0;
  return {
    byTopic,
    bySubject,
    overall,
    byTypeByTopic,
    byTypeBySubject,
    allByType,
    reviewedCardIds: new Set(latestByCard.keys()),
    reviewStatsByCard: new Map([...recordCounts].map(([id, counts]) => {
      const latest = latestByCard.get(id);
      return [id, {
        correct: counts.correct,
        wrong: counts.incorrect,
        total: counts.correct + counts.incorrect,
        latestReviewedAt: latest?.reviewedAt ?? null,
        latestReviewId: latest ? String(latest._id) : null,
      }];
    })),
    cardSummaries: rawCards.map((card) => ({ id: String(card._id), subjectId: String(card.subjectId), topicId: card.topicId ? String(card.topicId) : null, question: card.question, flashcardType: card.flashcardType })),
    latestReviewByCard: new Map([...latestByCard].map(([id, record]) => [id, { reviewedAt: record.reviewedAt, nextReviewAt: record.nextReviewAt }])),
    reviewDays: options.includeReviewDays === false ? new Set<string>() : compactReviewDays ?? new Set(records.map((record) => studyDayKey(new Date(record.reviewedAt), timezone))),
    reviewHistory: includeHistory ? records : [],
    ...(options.includeCatalog ? {
      subjectCatalog: subjects.map((subject) => ({ id: String(subject._id), name: subject.name })),
      topicCatalog: topics.map((topic) => ({ id: String(topic._id), subjectId: String(topic.subjectId), name: topic.name })),
    } : {}),
    // Compatibility aliases retained for existing quiz and progress consumers.
    all: overall.mastered,
  };
}

export function getSubjectMastery(userId: Types.ObjectId | string, subjectIds?: Types.ObjectId[], options: SubjectMasteryOptions = {}) {
  return measureServerOperation("mastery calculation", () => computeSubjectMastery(userId, subjectIds, options));
}

/** Current consecutive-correct streak for cards in this session's selected quiz type. */
export async function sessionMastery(userId: Types.ObjectId | string, session: SessionDoc): Promise<Map<string, number>> {
  return computeStreaks(userId, [...new Set(session.questions.map((q) => String(q.flashcardId)))], session.type);
}

export function summarize(session: SessionDoc, streaks?: Map<string, number>): QuizSummary {
  const total = session.questions.length;
  const answered = session.questions.filter((q) => q.answered).length;
  const correct = session.questions.filter((q) => q.answered && q.correct).length;
  const incorrect = answered - correct;
  const latest = latestByCard(session);
  const cards = latest.size;
  const mastered = streaks
    ? [...latest.values()].filter((q) => (streaks.get(String(q.flashcardId)) ?? 0) >= MASTERY_STREAK).length
    : [...latest.values()].filter((q) => q.answered && q.correct).length;
  const firstTryCorrect = session.questions.filter((q) => (q.round ?? 1) === 1 && q.answered && q.correct).length;
  const rounds = session.questions.reduce((max, q) => Math.max(max, q.round ?? 1), 1);
  return { total, answered, correct, incorrect, accuracy: answered ? Math.round((correct / answered) * 100) : 0, cards, mastered, firstTryCorrect, rounds };
}

/** The most recent question for each card, so retries replace earlier misses. */
function latestByCard(session: SessionDoc): Map<number, StoredQuestionDoc> {
  const map = new Map<number, StoredQuestionDoc>();
  session.questions.forEach((q, i) => map.set(q.origin ?? i, q));
  return map;
}

function publicMastery(session: SessionDoc, streaks?: Map<string, number>) {
  const mastery: Record<number, number> = {};
  session.questions.forEach((q, i) => {
    mastery[q.origin ?? i] = streaks?.get(String(q.flashcardId)) ?? 0;
  });
  return mastery;
}

/** Browser-safe view of a session. Answer keys appear only for questions already submitted. */
export function toPublicSession(session: SessionDoc, streaks?: Map<string, number>): PublicSession {
  const current = session.questions.findIndex(q => !q.answered);
  const questions: PublicQuestion[] = session.questions.map((q, index) => ({
    index,
    type: questionType(q, session),
    round: q.round ?? 1,
    cardIndex: q.origin ?? index,
    ...priorMistakeState(q, session.questions),
    ...(q.learningStatus && { learningStatus: q.learningStatus }),
    prompt: q.prompt,
    ...publicSupport(q, index === current),
    ...(["multiple-choice", "enumeration-multiple-choice"].includes(questionType(q, session)) ? { options: q.options ?? [] } : {}),
    ...(questionType(q, session) === "true-false" ? { statement: q.statement ?? "" } : {}),
    ...(questionType(q, session) === "enumeration-identification" ? { itemCount: q.expectedItems?.length ?? 0 } : {}),
  }));
  const results: Record<number, QuestionResult> = {};
  session.questions.forEach((q, index) => {
    if (!q.answered) return;
    const result = resultFor(q, session);
    const { type } = questions[index];
    // Only completed answer review needs the stored list for these renderers.
    if (session.status === "completed" && q.expectedItems?.length && (type === "true-false" || type === "enumeration-multiple-choice")) {
      result.correctItems = q.expectedItems;
    }
    results[index] = result;
  });
  const mastery = publicMastery(session, streaks);
  return {
    id: String(session._id),
    subjectId: session.subjectId ? String(session.subjectId) : null,
    subjectName: session.subjectName,
    scope: session.scope ?? (session.topicId ? "topic" : session.subjectId ? "subject" : "all"),
    reviewFilter: session.reviewFilter === "due" ? "due" : "all",
    topicId: session.topicId ? String(session.topicId) : null,
    topicName: session.topicName ?? null,
    type: session.type,
    status: session.status,
    questions,
    results,
    summary: session.status === "completed" ? summarize(session, streaks) : null,
    cardTotal: latestByCard(session).size,
    mastery,
    masteryTarget: MASTERY_STREAK,
    completedAt: session.status === "completed" && session.completedAt ? new Date(session.completedAt).toISOString() : null,
  };
}

export async function loadSession(userId: Types.ObjectId | string, sessionId: string): Promise<SessionDoc | null> {
  if (!isValidObjectId(sessionId)) return null;
  await measureServerOperation("quiz database connection", connectToDatabase);
  const session = await measureServerOperation("quiz session query", () => QuizSession.findOne({ _id: sessionId, userId, expiresAt: { $gt: new Date() } }).lean(), { database: true });
  const loaded = (session as unknown as SessionDoc | null) ?? null;
  if (!loaded) return null;
  const pendingIndexes = loaded.questions.flatMap((question, index) => question.reviewRecordPending ? [index] : []);
  for (const index of pendingIndexes) {
    await ensureReviewRecord(userId, loaded, index);
    await measureServerOperation("recovered answer pending marker update", () => QuizSession.updateOne(
      { _id: loaded._id, userId, [`questions.${index}.reviewRecordPending`]: true },
      { $set: { [`questions.${index}.reviewRecordPending`]: false } },
    ), { database: true });
    loaded.questions[index].reviewRecordPending = false;
  }
  return loaded;
}

/** Idempotently finish the durable half of an answer after a crash or transient write failure. */
async function ensureReviewRecord(userId: Types.ObjectId | string, session: SessionDoc, index: number) {
  const q = session.questions[index];
  if (!q?.answered || typeof q.correct !== "boolean") throw new Error("An incomplete saved quiz answer cannot be repaired.");
  const type = questionType(q, session);
  const isEnumeration = type === "enumeration-identification" || type === "enumeration-multiple-choice";
  const identity = String(q.origin ?? index);
  const reviewedAt = q.answeredAt ?? new Date();
  const result = await measureServerOperation("review record persistence", () => ReviewRecord.findOneAndUpdate(
    { userId, quizSessionId: session._id, quizQuestionIndex: index },
    { $setOnInsert: {
      userId,
      flashcardId: q.flashcardId,
      result: q.correct ? "correct" : "wrong",
      questionType: session.type,
      reviewedAt,
      nextReviewAt: computeNextReviewAt(q.correct ? "correct" : "wrong", reviewedAt),
      quizSessionId: session._id,
      questionIdentity: identity,
      quizQuestionIndex: index,
      quizRound: q.round ?? 1,
      achievementSubjectId: q.achievementSubjectId ?? undefined,
      achievementDayKey: q.achievementDayKey ?? undefined,
      enumerationFullyCorrect: isEnumeration && q.correct && (q.round ?? 1) >= 1,
      achievementEventsRecorded: false,
    } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean(), { database: true });
  if (!result) throw new Error("The durable answer record could not be confirmed.");
  return result;
}

type AnswerInput = { questionIndex?: unknown; selectedIndex?: unknown; answer?: unknown; answers?: unknown; truth?: unknown };

export async function submitAnswer(userId: Types.ObjectId | string, sessionId: string, input: AnswerInput, studyTimezone?: string) {
  const session = await measureServerOperation("quiz session retrieval", () => loadSession(userId, sessionId));
  if (!session) return fail(404, "This quiz session has expired or could not be found.");
  if (session.status === "completed") return fail(409, "This quiz is already finished.");
  if (session.expiresAt && session.expiresAt.getTime() <= Date.now()) return fail(404, "This quiz session has expired or could not be found.");

  const index = input.questionIndex;
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= session.questions.length) {
    return fail(400, "That question could not be found.");
  }
  const q = session.questions[index];

  // Repeated request for an answered question: return the saved result, record nothing.
  if (q.answered) return { ok: true as const, duplicate: true, result: resultFor(q, session), progress: summarize(session), mastery: publicMastery(session, await measureServerOperation("mastery calculation", () => sessionMastery(userId, session))) };

  if (session.questions.findIndex(attempt => !attempt.answered) !== index) {
    return fail(409, "Answer the current question first.");
  }

  let correct: boolean;
  const set: Record<string, unknown> = {};
  const prefix = `questions.${index}`;

  const qType = questionType(q, session);
  if (qType === "multiple-choice" || qType === "enumeration-multiple-choice") {
    const sel = input.selectedIndex;
    if (typeof sel !== "number" || !Number.isInteger(sel) || sel < 0 || sel >= (q.options?.length ?? 0)) {
      return fail(400, qType === "multiple-choice" ? "Choose one of the answer options." : "Choose one of the lists.");
    }
    correct = sel === q.correctIndex;
    set[`${prefix}.selectedIndex`] = sel;
  } else if (qType === "identification") {
    if (typeof input.answer !== "string") return fail(400, "Type your answer first.");
    const typed = sanitizeTyped(input.answer, MAX_TYPED_ANSWER_LENGTH).trim();
    if (!typed) return fail(400, "Type your answer first.");
    // Exact match after normalization only. No substring or fuzzy matching.
    correct = normalizeText(typed) === normalizeText(q.expectedAnswer);
    set[`${prefix}.userAnswer`] = typed;
  } else if (qType === "enumeration-identification") {
    if (!Array.isArray(input.answers) || input.answers.length > ENUM_MAX_ITEMS * 2 || input.answers.some((a) => typeof a !== "string")) {
      return fail(400, "Type the items of the list first.");
    }
    const typed = (input.answers as string[]).map((a) => sanitizeTyped(a, MAX_ENUM_ITEM_LENGTH).trim()).filter(Boolean);
    if (typed.length === 0) return fail(400, "Type at least one item first.");
    correct = gradeEnumeration(q.expectedItems ?? [], typed).correct;
    set[`${prefix}.userAnswers`] = typed;
  } else {
    if (typeof input.truth !== "boolean") return fail(400, "Choose True or False.");
    correct = input.truth === Boolean(q.truth);
  }
  set[`${prefix}.correct`] = correct;
  set[`${prefix}.answered`] = true;
  const now = new Date();
  const account = studyTimezone === undefined
    ? await measureServerOperation("answer timezone lookup", () => User.findById(userId).select("settings.studyTimezone").lean(), { database: true })
    : null;
  const dayKey = studyDayKey(now, studyTimezone ?? account?.settings?.studyTimezone ?? "UTC");
  set[`${prefix}.answeredAt`] = now;
  set[`${prefix}.reviewRecordPending`] = true;
  set[`${prefix}.achievementDayKey`] = dayKey;
  if (session.subjectId) set[`${prefix}.achievementSubjectId`] = session.subjectId;

  // Atomic claim: only the first request for this question can flip answered false -> true.
  const claimed = await measureServerOperation("atomic answer update", () => QuizSession.findOneAndUpdate(
    { _id: session._id, userId, status: "active", expiresAt: { $gt: now }, [`${prefix}.answered`]: false },
    { $set: { ...set, lastActivityAt: now, expiresAt: activeExpiry(now) } },
    { new: true, projection: { _id: 1, userId: 1, subjectId: 1, subjectName: 1, scope: 1, topicId: 1, topicName: 1, type: 1, status: 1, questions: 1, expiresAt: 1, lastActivityAt: 1 } },
  ).lean(), { database: true });
  if (!claimed) {
    const fresh = await measureServerOperation("duplicate answer recovery lookup", () => loadSession(userId, sessionId));
    if (fresh?.questions[index]?.answered) {
      return { ok: true as const, duplicate: true, result: resultFor(fresh.questions[index], fresh), progress: summarize(fresh), mastery: publicMastery(fresh, await measureServerOperation("mastery calculation", () => sessionMastery(userId, fresh))) };
    }
    return fail(409, "This answer could not be saved. Please try again.");
  }

  const isEnumeration = qType === "enumeration-identification" || qType === "enumeration-multiple-choice";
  const enumerationFullyCorrect = isEnumeration && correct && (q.round ?? 1) >= 1;
  try {
    await ensureReviewRecord(userId, claimed as unknown as SessionDoc, index);
    await measureServerOperation("answer pending marker update", () => QuizSession.updateOne(
      { _id: session._id, userId, [`${prefix}.reviewRecordPending`]: true },
      { $set: { [`${prefix}.reviewRecordPending`]: false } },
    ), { database: true });
    try {
      await measureServerOperation("answer achievement event persistence", () => recordAchievementEvent(String(userId), {
        idempotencyKey: `quiz-answer:${String(session._id)}:${index}`,
        kind: "quiz-answer",
        occurredAt: now,
        dayKey,
        ...(session.subjectId ? { subjectId: String(session.subjectId) } : {}),
        sessionId: String(session._id),
        ...(session.createdAt ? { sessionStartedAt: session.createdAt } : {}),
        questionIdentity: String(q.origin ?? index),
        // Recall milestones count original first-round answers; retries never inflate this total.
        correct: (q.round ?? 1) === 1 && correct,
      }));
      if (enumerationFullyCorrect) {
        const originalCard = await measureServerOperation("enumeration metadata lookup", () => Flashcard.findOne({ _id: q.flashcardId, userId }).select("flashcardType").lean(), { database: true });
        if (originalCard?.flashcardType === "items") await measureServerOperation("enumeration achievement persistence", () => recordAchievementEvent(String(userId), {
          idempotencyKey: `enumeration-correct:${String(session._id)}:${String(q.origin ?? index)}`,
          kind: "quiz-answer", occurredAt: now, dayKey, ...(session.subjectId ? { subjectId: String(session.subjectId) } : {}), sessionId: String(session._id), ...(session.createdAt ? { sessionStartedAt: session.createdAt } : {}),
          questionIdentity: String(q.origin ?? index), correct: false, enumerationFullyCorrect: true,
        }));
      }
      await measureServerOperation("study-day achievement persistence", () => recordAchievementEvent(String(userId), { idempotencyKey: `study-day:${dayKey}`, kind: "study-day", occurredAt: now, dayKey }));
      await measureServerOperation("achievement pending marker update", () => ReviewRecord.updateOne({ userId, quizSessionId: session._id, quizQuestionIndex: index }, { $set: { achievementEventsRecorded: true } }), { database: true });
    } catch (eventError) {
      // The persisted ReviewRecord carries a retry marker for badge reconciliation.
      console.error("Achievement activity could not be recorded; it can be reconciled from study records.", eventError);
    }
  } catch (error) {
    // Undo the claim so the learner can retry and no answer is lost or scored without a record.
    // Leave the saved answer claimed; loadSession repairs its pending ReviewRecord on retry.
    console.error("Unable to save review record.", error);
    return fail(500, "We couldn’t save that answer. Please try again.");
  }

  const savedSession = claimed as unknown as SessionDoc;
  const streaks = await measureServerOperation("mastery calculation", () => sessionMastery(userId, savedSession));
  return { ok: true as const, duplicate: false, result: resultFor(savedSession.questions[index], savedSession), progress: summarize(savedSession), mastery: publicMastery(savedSession, streaks) };
}

export async function finishSession(userId: Types.ObjectId | string, sessionId: string, studyTimezone?: string) {
  const session = await measureServerOperation("finish session retrieval", () => loadSession(userId, sessionId));
  if (!session) return fail(404, "This quiz session has expired or could not be found.");
  if (session.questions.some((q) => !q.answered)) return fail(409, "Answer every question before finishing.");

  let streaks = await measureServerOperation("finish mastery calculation", () => sessionMastery(userId, session));
  let transitioned = false;

  if (session.status === "active") {
    // A review is complete only when every card has reached the mastery streak.
    // Cards that are not mastered yet come back in a new round (wrong answers reset the streak).
    const pending = [...latestByCard(session).entries()].filter(([, q]) => (streaks.get(String(q.flashcardId)) ?? 0) < MASTERY_STREAK);
    if (pending.length > 0) {
      const usable = await loadUsableCards(userId);
      const byId = new Map(usable.map((c) => [c.id, c]));
      const round = session.questions.reduce((max, q) => Math.max(max, q.round ?? 1), 1) + 1;
      const prioritized = prioritizePending(pending.map(([origin, question]) => ({ origin, question, correct: question.correct })), shuffle);
      const now = new Date();
      const schedules = await loadLatestReviewSchedules(userId, pending.filter(([, q]) => q.correct !== false).map(([, q]) => q.flashcardId)).catch(() => undefined);
      const next = prioritized.flatMap(({ origin, question: q }) => {
        const card = byId.get(String(q.flashcardId));
        const built = card ? buildQuestionForCard(card, usable, session.type) : null;
        if (!built) return [];
        const attempt = { ...built, flashcardId: new Types.ObjectId(built.flashcardId), round, origin, answered: false };
        const prior = priorMistakeState<StoredQuestionDoc>(attempt, session.questions);
        return [{ ...attempt, learningStatus: learningStatus(String(q.flashcardId), schedules, streaks, now, prior) }];
      });
      if (next.length > 0) {
        const n = session.questions.length;
        const activityAt = new Date();
        // Guard: only one concurrent finish can append this round.
        await measureServerOperation("retry round persistence", () => QuizSession.updateOne(
          { _id: session._id, userId, status: "active", [`questions.${n}`]: { $exists: false } },
          { $push: { questions: { $each: next } }, $set: { lastActivityAt: activityAt, expiresAt: activeExpiry(activityAt) } },
        ), { database: true });
        const fresh = await measureServerOperation("retry round reload", () => loadSession(userId, sessionId));
        if (!fresh) return fail(404, "This quiz session has expired or could not be found.");
        streaks = await measureServerOperation("retry round mastery calculation", () => sessionMastery(userId, fresh));
        return { ok: true as const, done: false as const, session: toPublicSession(fresh, streaks) };
      }
    }
    const completedAt = new Date();
    const completionUpdate = await measureServerOperation("finish session persistence", () => QuizSession.updateOne({ _id: session._id, userId, status: "active" }, { $set: { status: "completed", completedAt, lastActivityAt: completedAt, expiresAt: new Date(completedAt.getTime() + SESSION_TTL_HOURS * 3_600_000) } }), { database: true });
    transitioned = completionUpdate.modifiedCount > 0;
  }
  const fresh = await measureServerOperation("completed session reload", () => loadSession(userId, sessionId));
  if (!fresh || fresh.status !== "completed") return fail(500, "We couldn’t finish this review. Please try again.");
  const finalStreaks = await measureServerOperation("completed session mastery calculation", () => sessionMastery(userId, fresh));
  const publicSession = toPublicSession(fresh, finalStreaks);
  if (publicSession.status !== "completed" || !publicSession.summary) return fail(500, "Could not load the completed review results. Please try again.");
  // Capture compact durable evidence while the temporary completed session is still available.
  // The stable session key makes this safe on completion retries and preserves the 24-hour TTL.
  const originalQuestions = fresh.questions.filter((question) => (question.round ?? 1) === 1);
  const firstAttemptCorrectCount = originalQuestions.filter((question) => question.correct === true).length;
  const scorePercent = originalQuestions.length ? (firstAttemptCorrectCount / originalQuestions.length) * 100 : 0;
  const account = studyTimezone === undefined ? await measureServerOperation("finish timezone lookup", () => User.findById(userId).select("settings.studyTimezone").lean(), { database: true }) : null;
  const timezone = studyTimezone ?? account?.settings?.studyTimezone ?? "UTC";
  const completedDay = studyDayKey(fresh.completedAt ?? new Date(), timezone);
  try {
    await measureServerOperation("quiz completion event persistence", () => recordAchievementEvent(String(userId), {
      idempotencyKey: `quiz-completed:${String(fresh._id)}`,
      kind: "quiz-completed",
      occurredAt: fresh.completedAt ?? new Date(),
      dayKey: completedDay,
      ...(fresh.subjectId ? { subjectId: String(fresh.subjectId) } : {}),
      sessionId: String(fresh._id),
      ...(fresh.createdAt ? { sessionStartedAt: fresh.createdAt } : {}),
      subjectName: fresh.subjectName,
      quizType: fresh.type,
      answeredCount: fresh.questions.filter((question) => question.answered).length,
      correctCount: fresh.questions.filter((question) => question.answered && question.correct === true).length,
      originalQuestionCount: originalQuestions.length,
      firstAttemptCorrectCount,
      scorePercent,
    }));
    const resumedAfterWork = Boolean(fresh.resumedAt && originalQuestions.some((question) => question.answeredAt && question.answeredAt <= fresh.resumedAt!));
    if (resumedAfterWork) await measureServerOperation("resumed completion event persistence", () => recordAchievementEvent(String(userId), {
      idempotencyKey: `resumed-quiz-completed:${String(fresh._id)}`,
      kind: "resumed-quiz-completed",
      occurredAt: fresh.completedAt ?? new Date(),
      dayKey: completedDay,
      ...(fresh.subjectId ? { subjectId: String(fresh.subjectId) } : {}),
      sessionId: String(fresh._id),
      ...(fresh.createdAt ? { sessionStartedAt: fresh.createdAt } : {}),
      resumed: true,
    }));
  } catch (eventError) {
    // Keep the client in a retryable state so the completed session can repair its durable evidence.
    console.error("Quiz completed; durable achievement evidence could not be recorded yet.", eventError);
    return fail(503, "The quiz is complete, but its study history could not be saved. Please retry to finish syncing it.");
  }
  return { ok: true as const, done: true as const, transitioned, summary: publicSession.summary, session: publicSession };
}


