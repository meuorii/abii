import { redirect } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { ReviewOverview, type ReviewSubjectItem, type ReviewTopicItem } from "@/components/review/review-overview";
import { getSubjectMastery, listActiveSessions } from "@/lib/quiz/service";
import { emptyTypeProgress, type ActiveQuizSummary } from "@/lib/quiz/types";
import { currentConsecutiveDayStreak, getStudyDayWindow, normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import type { DueReviewQueueCard } from "@/components/review/due-review-queue";
import { isReviewDue } from "@/lib/quiz/schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReviewRecordRow = {
  flashcardId: unknown;
  result?: "correct" | "wrong";
  reviewedAt?: Date;
  nextReviewAt?: Date | null;
};

type PageProps = { searchParams: Promise<{ subjectId?: string | string[] }> };

export default async function ReviewPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const subjectId = Array.isArray(params.subjectId) ? params.subjectId[0] : params.subjectId;
  if (subjectId) redirect(`/review/setup?subjectId=${encodeURIComponent(subjectId)}`);

  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  let loadFailed = false;
  let subjects: ReviewSubjectItem[] = [];
  let topics: ReviewTopicItem[] = [];
  let totalCards = 0;
  let dueCount = 0;
  let reviewedUniqueCount = 0;
  let reviewedTodayUnique = 0;
  let reviewAttemptsToday = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let streak = 0;
  let masteryTotal = 0;
  let activeSessions: ActiveQuizSummary[] = [];
  let dueReviewQueue: DueReviewQueueCard[] = [];
  let scheduleIssueCount = 0;

  try {
    await connectToDatabase();
    const userId = user._id;
    const now = new Date();
    const timezone = normalizeStudyTimezone(user.settings?.studyTimezone);
    const todayKey = studyDayKey(now, timezone);
    const { start: todayStart, end: tomorrowStart } = getStudyDayWindow(todayKey, timezone);
    const [subjectDocs, topicDocs, mastery] = await Promise.all([
      Subject.find({ userId }).select("_id name").lean(),
      Topic.find({ userId }).select("_id subjectId name position").sort({ position: 1, name: 1 }).lean(),
      getSubjectMastery(userId, undefined, { studyTimezone: timezone }),
    ]);
    const cards = mastery.cardSummaries;
    const records = mastery.reviewHistory as ReviewRecordRow[];
    activeSessions = await listActiveSessions(userId);

    totalCards = cards.length;
    masteryTotal = mastery.overall.mastered;
    const latestByCard = new Map<string, ReviewRecordRow>();
    const reviewedCardIds = new Set<string>();
    const reviewedTodayCardIds = new Set<string>();
    const reviewedDays = new Set<string>();
    const reviewedBySubject = new Map<string, Set<string>>();
    const cardsBySubject = new Map<string, number>();
    const cardsByTopic = new Map<string, number>();
    const topicSubjectById = new Map(topicDocs.map((topic) => [String(topic._id), String(topic.subjectId)]));
    const latestSubjectActivity = new Map<string, number>();

    for (const card of cards) {
      const subjectId = card.subjectId;
      cardsBySubject.set(subjectId, (cardsBySubject.get(subjectId) ?? 0) + 1);
      if (card.topicId && topicSubjectById.get(card.topicId) === subjectId) {
        const topicId = card.topicId;
        cardsByTopic.set(topicId, (cardsByTopic.get(topicId) ?? 0) + 1);
      }
    }

    for (const record of records) {
      const cardId = String(record.flashcardId);
      if (!latestByCard.has(cardId)) latestByCard.set(cardId, record);
      reviewedCardIds.add(cardId);
      const reviewedAt = record.reviewedAt ? new Date(record.reviewedAt) : null;
      if (reviewedAt && !Number.isNaN(reviewedAt.getTime())) {
        reviewedDays.add(studyDayKey(reviewedAt, timezone));
        if (reviewedAt >= todayStart && reviewedAt < tomorrowStart) {
          reviewAttemptsToday += 1;
          reviewedTodayCardIds.add(cardId);
        }
      }
      if (record.result === "correct") correctCount += 1;
      if (record.result === "wrong") wrongCount += 1;
    }

    const subjectByCard = new Map(cards.map((card) => [card.id, card.subjectId]));
    for (const record of records) {
      const subjectId = subjectByCard.get(String(record.flashcardId));
      if (!subjectId) continue;
      const reviewedAt = record.reviewedAt ? new Date(record.reviewedAt).getTime() : 0;
      latestSubjectActivity.set(subjectId, Math.max(latestSubjectActivity.get(subjectId) ?? 0, Number.isFinite(reviewedAt) ? reviewedAt : 0));
      const set = reviewedBySubject.get(subjectId) ?? new Set<string>();
      set.add(String(record.flashcardId));
      reviewedBySubject.set(subjectId, set);
    }

    const subjectNames = new Map(subjectDocs.map((subject) => [String(subject._id), subject.name]));
    const topicNames = new Map(topicDocs.map((topic) => [String(topic._id), topic.name]));
    dueReviewQueue = cards.flatMap((card) => {
      const latest = latestByCard.get(card.id);
      let category: DueReviewQueueCard["category"];
      if (!latest) {
        category = "new";
      } else {
        const nextReviewAt = latest.nextReviewAt;
        if (nextReviewAt != null && Number.isNaN(new Date(nextReviewAt).getTime())) {
          scheduleIssueCount += 1;
          return [];
        }
        if (!isReviewDue(nextReviewAt, now)) return [];
        category = nextReviewAt == null ? "unclassified" : latest.result === "correct" ? "scheduled" : latest.result === "wrong" ? "practice" : "unclassified";
      }
      return [{
        id: card.id,
        question: card.question,
        subjectId: card.subjectId,
        subjectName: subjectNames.get(card.subjectId) ?? "Subject unavailable",
        topicId: card.topicId,
        topicName: card.topicId ? topicNames.get(card.topicId) ?? null : null,
        category,
      }];
    });
    dueCount = dueReviewQueue.length;

    reviewedUniqueCount = reviewedCardIds.size;
    reviewedTodayUnique = reviewedTodayCardIds.size;
    streak = currentConsecutiveDayStreak(reviewedDays, todayKey);

    subjects = subjectDocs
      .map((subject) => {
        const id = String(subject._id);
        const flashcardCount = cardsBySubject.get(id) ?? 0;
        return {
          id,
          name: subject.name,
          flashcardCount,
          progress: mastery.bySubject.get(id)?.progress ?? 0,
          lastReviewedAt: latestSubjectActivity.get(id) ?? 0,
          mastered: mastery.bySubject.get(id)?.mastered ?? 0,
          typeMastery: mastery.byTypeBySubject.get(id) ?? emptyTypeProgress(),
        };
      })
      .filter((subject) => subject.flashcardCount > 0 || subject.name)
      .sort((a, b) => (b.lastReviewedAt - a.lastReviewedAt) || a.name.localeCompare(b.name))
      .slice(0, 4);

    topics = topicDocs
      .map((topic) => {
        const id = String(topic._id);
        const subjectId = String(topic.subjectId);
        const stats = mastery.byTopic.get(id);
        return {
          id,
          subjectId,
          subjectName: subjectNames.get(subjectId) ?? "Subject",
          name: topic.name,
          flashcardCount: cardsByTopic.get(id) ?? 0,
          mastered: stats?.mastered ?? 0,
          progress: stats?.progress ?? 0,
        };
      })
      .filter((topic) => topic.flashcardCount > 0)
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName) || a.name.localeCompare(b.name))
      .slice(0, 8);
  } catch (error) {
    console.error("Review overview data could not be loaded.", error);
    loadFailed = true;
  }

  return (
    
      <div className="space-y-6 p-4 sm:p-6 xl:p-7">
        <AbiiPageHero
          variant="review"
          headingId="review-hero-title"
          eyebrow={<p>{firstName === "there" ? "Keep going!" : `Keep going, ${firstName}!`}</p>}
          title={<h1 className="abii-hero-heading">Review your cards and make them <span className="abii-hero-emphasis">stick!</span></h1>}
          description={<p className="max-w-[500px]">Practice what you&apos;ve learned and strengthen your recall.</p>}
          mascotSrc="/dashboard-hero/review.png"
          mascotAlt=""
          priority
        />

        <ReviewOverview
            subjects={subjects}
            topics={topics}
            totalCards={totalCards}
            totalMastered={masteryTotal}
            dueCount={dueCount}
            reviewedUniqueCount={reviewedUniqueCount}
            reviewedTodayUnique={reviewedTodayUnique}
            reviewAttemptsToday={reviewAttemptsToday}
            correctCount={correctCount}
            wrongCount={wrongCount}
            streak={streak}
            activeSessions={activeSessions}
            dueReviewQueue={dueReviewQueue}
            scheduleIssueCount={scheduleIssueCount}
            loadFailed={loadFailed}
          />
      </div>
    
  );
}



