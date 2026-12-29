import { redirect } from "next/navigation";
import { ReviewSetup } from "@/components/review/review-setup";
import { getCurrentUser } from "@/lib/auth/session";
import { loadReviewSetup } from "@/lib/review/setup";
import { withServerPagePerformanceTrace } from "@/lib/performance/server-timing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ subjectId?: string | string[]; topicId?: string | string[]; reviewFilter?: string | string[] }> };

export default function ReviewSetupPage(props: PageProps) {
  return withServerPagePerformanceTrace("review.setup", () => renderReviewSetupPage(props));
}

async function renderReviewSetupPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const requested = Array.isArray(params.subjectId) ? params.subjectId[0] : params.subjectId;
  const requestedTopicId = Array.isArray(params.topicId) ? params.topicId[0] : params.topicId;
  const requestedFilter = Array.isArray(params.reviewFilter) ? params.reviewFilter[0] : params.reviewFilter;
  const initialReviewFilter = requestedFilter === "due" ? "due" : "all";
  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  const { subjects, allEligible, allDueEligible, allDueCardCount, totalCards, allProgress, allTypeMastery, loadFailed } = await loadReviewSetup(user._id);

  const requestedTopicSubjectId = requestedTopicId ? subjects.find((subject) => subject.topics.some((topic) => topic.id === requestedTopicId))?.id ?? null : null;
  const validRequestedSubjectId = requested && subjects.some((subject) => subject.id === requested) ? requested : null;
  const initialSubjectId = validRequestedSubjectId ?? requestedTopicSubjectId;
  const initialTopicId = requestedTopicSubjectId && (!validRequestedSubjectId || validRequestedSubjectId === requestedTopicSubjectId) ? requestedTopicId ?? null : null;

  return (
    
      <ReviewSetup
        firstName={firstName}
        subjects={subjects}
        allEligible={allEligible}
        allDueEligible={allDueEligible}
        allDueCardCount={allDueCardCount}
        totalCards={totalCards}
        allProgress={allProgress}
        allTypeMastery={allTypeMastery}
        initialSubjectId={initialSubjectId}
        initialTopicId={initialTopicId}
        initialReviewFilter={initialReviewFilter}
        loadFailed={loadFailed}
      />
    
  );
}


