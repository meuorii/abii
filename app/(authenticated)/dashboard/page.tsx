import { redirect } from "next/navigation";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { getCurrentUser } from "@/lib/auth/session";
import { loadDashboardReview } from "@/lib/dashboard/review-data";
import { logServerDuration, measureServerOperation } from "@/lib/performance/server-timing";
import { normalizeStudyTimezone } from "@/lib/badges/study-day";
import { loadStudyCalendar } from "@/lib/progress/analytics";
import type { StudyCalendarInitialResult } from "@/lib/progress/study-calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const pageStartedAt = performance.now();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const now = new Date();

  const [review, calendar] = await Promise.allSettled([
    measureServerOperation("dashboard review retrieval", () => loadDashboardReview(user._id, now), { database: true }),
    measureServerOperation("dashboard study calendar retrieval", () => loadStudyCalendar(user._id, undefined, now), { database: true }),
  ]);
  if (review.status === "rejected") console.error("Dashboard review data could not be loaded.", review.reason);
  if (calendar.status === "rejected") console.error("Dashboard study calendar data could not be loaded.", calendar.reason);
  const initialStudyCalendar: StudyCalendarInitialResult = calendar.status === "fulfilled"
    ? { status: "success", data: calendar.value }
    : { status: "error" };

  logServerDuration("dashboard server rendering", pageStartedAt);
  return (
    <DashboardOverview
      firstName={user.name.trim().split(/\s+/)[0] || "there"}
      studyTimezone={normalizeStudyTimezone(user.settings?.studyTimezone)}
      initialReview={review.status === "fulfilled" ? review.value : null}
      initialStudyCalendar={initialStudyCalendar}
    />
  );
}
