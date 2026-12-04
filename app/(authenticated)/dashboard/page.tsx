import { redirect } from "next/navigation";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Subject } from "@/models/Subject";
import { getSubjectMastery } from "@/lib/quiz/service";
import { logServerDuration, measureServerOperation } from "@/lib/performance/server-timing";
import { currentConsecutiveDayStreak, normalizeStudyTimezone, studyDayKey } from "@/lib/badges/study-day";
import { loadStudyCalendar } from "@/lib/progress/analytics";
import type { StudyCalendarInitialResult } from "@/lib/progress/study-calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SubjectSummary = { id: string; name: string; flashcardCount: number; progress: number };

export default async function DashboardPage() {
  const pageStartedAt = performance.now();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const now = new Date();
  const timezone = normalizeStudyTimezone(user.settings?.studyTimezone);

  let subjects: SubjectSummary[] = [];
  let dueCount = 0;
  let totalCards = 0;
  let overallMastery = { progress: 0 };
  let currentStreak = 0;
  let loadFailed = false;
  let initialStudyCalendar: StudyCalendarInitialResult = { status: "error" };

  try {
    await connectToDatabase();
    const userId = user._id;
    const reviewDataPromise = measureServerOperation("dashboard data retrieval", () => Promise.all([
      Subject.find({ userId }).select("_id name").sort({ name: 1 }).lean(),
      getSubjectMastery(userId, undefined, { includeHistory: false, studyTimezone: timezone }),
    ]));
    const calendarDataPromise = measureServerOperation("dashboard study calendar retrieval", () => loadStudyCalendar(userId, undefined, now), { database: true });
    const [reviewResult, calendarResult] = await Promise.allSettled([reviewDataPromise, calendarDataPromise]);

    if (calendarResult.status === "fulfilled") initialStudyCalendar = { status: "success", data: calendarResult.value };
    else console.error("Dashboard study calendar data could not be loaded.", calendarResult.reason);
    if (reviewResult.status === "rejected") throw reviewResult.reason;
    const [subjectDocs, mastery] = reviewResult.value;
    overallMastery = { progress: mastery.overall.progress };

    const cards = mastery.cardSummaries;
    const studyDays = mastery.reviewDays;
    totalCards = cards.length;
    for (const card of cards) {
      const latest = mastery.latestReviewByCard.get(card.id);
      if (!latest || new Date(latest.nextReviewAt).getTime() <= now.getTime()) dueCount += 1;
    }

    const countBySubject = new Map<string, number>();
    for (const card of cards) {
      const key = card.subjectId;
      countBySubject.set(key, (countBySubject.get(key) ?? 0) + 1);
    }

    subjects = subjectDocs.map((subject) => {
      const id = String(subject._id);
      const count = countBySubject.get(id) ?? 0;
      const masteryStats = mastery.bySubject.get(id);
      return {
        id,
        name: subject.name,
        flashcardCount: count,
        progress: masteryStats?.progress ?? 0,
      };
    });

    const todayKey = studyDayKey(now, timezone);
    currentStreak = currentConsecutiveDayStreak(studyDays, todayKey);
  } catch (error) {
    console.error("Dashboard overview data could not be loaded.", error);
    loadFailed = true;
  }

  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  logServerDuration("dashboard server rendering", pageStartedAt);
  return (
    
      <DashboardOverview
        firstName={firstName}
        studyTimezone={timezone}
        userId={String(user._id)}
        dueCount={dueCount}
        totalCards={totalCards}
        overallMastery={overallMastery}
        currentStreak={currentStreak}
        subjects={subjects}
        loadFailed={loadFailed}
        initialStudyCalendar={initialStudyCalendar}
      />
    
  );
}
