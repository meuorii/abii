import "server-only";
import type { Types } from "mongoose";
import type { DueReviewQueueCard } from "@/components/review/due-review-queue";
import { getStudyDayWindow, studyDayKey } from "@/lib/badges/study-day";
import { connectToDatabase } from "@/lib/mongodb";
import { classifyReviewSchedule, type LatestReviewSchedule } from "@/lib/quiz/schedule";
import { Flashcard } from "@/models/Flashcard";
import { ReviewRecord } from "@/models/ReviewRecord";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";

/** The due-review queue and today's practice counts for one learner. */
export async function loadPractice(userId: Types.ObjectId, timezone: string) {
  await connectToDatabase();
  const now = new Date();
  const { start, end } = getStudyDayWindow(studyDayKey(now, timezone), timezone);
  const [subjects, topics, cards] = await Promise.all([
    Subject.find({ userId }).select("_id name").lean(),
    Topic.find({ userId }).select("_id subjectId name").lean(),
    Flashcard.find({ userId }).select("_id subjectId topicId question").lean(),
  ]);
  const records = cards.length ? await ReviewRecord.find({ userId, flashcardId: { $in: cards.map(card => card._id) } })
    .select("flashcardId result reviewedAt nextReviewAt").sort({ reviewedAt: -1, _id: -1 }).lean() : [];
  const latest = new Map<string, LatestReviewSchedule>();
  const today = new Set<string>();
  let attempts = 0;
  for (const record of records) {
    const id = String(record.flashcardId);
    if (!latest.has(id)) latest.set(id, record);
    if (record.reviewedAt >= start && record.reviewedAt < end) { today.add(id); attempts += 1; }
  }
  const subjectNames = new Map(subjects.map(subject => [String(subject._id), subject.name]));
  const topicById = new Map(topics.map(topic => [String(topic._id), topic]));
  const queue: DueReviewQueueCard[] = [];
  let scheduleIssueCount = 0;
  for (const card of cards) {
    const category = classifyReviewSchedule(latest.get(String(card._id)), now);
    if (category === "later") continue;
    if (category === "invalid") { scheduleIssueCount += 1; continue; }
    const subjectId = String(card.subjectId);
    const topic = topicById.get(String(card.topicId));
    const ownedTopic = topic && String(topic.subjectId) === subjectId ? topic : undefined;
    queue.push({
      id: String(card._id), question: card.question, subjectId,
      subjectName: subjectNames.get(subjectId) ?? "Subject unavailable",
      topicId: ownedTopic ? String(ownedTopic._id) : null, topicName: ownedTopic?.name ?? null, category,
    });
  }
  return { totalCards: cards.length, reviewedToday: today.size, attempts, queue, scheduleIssueCount };
}
