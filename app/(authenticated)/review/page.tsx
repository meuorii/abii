import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ReviewOverview } from "@/components/review/review-overview";
import { listActiveSessions } from "@/lib/quiz/service";
import { normalizeStudyTimezone } from "@/lib/badges/study-day";
import { loadPractice } from "@/lib/review/practice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ subjectId?: string | string[] }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId } = await searchParams;
  const subject = Array.isArray(subjectId) ? subjectId[0] : subjectId;
  if (subject) redirect(`/review/setup?subjectId=${encodeURIComponent(subject)}`);

  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  const [practice, sessions] = await Promise.allSettled([
    loadPractice(user._id, normalizeStudyTimezone(user.settings?.studyTimezone)),
    listActiveSessions(user._id),
  ]);
  if (practice.status === "rejected") console.error("Review practice data could not be loaded.", practice.reason);
  if (sessions.status === "rejected") console.error("Unfinished review sessions could not be loaded.", sessions.reason);
  return <ReviewOverview firstName={firstName} practice={practice.status === "fulfilled" ? practice.value : null} sessions={sessions.status === "fulfilled" ? sessions.value : null} />;
}
