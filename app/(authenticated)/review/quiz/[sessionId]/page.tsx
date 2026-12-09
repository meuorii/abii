import Link from "next/link";
import { redirect } from "next/navigation";
import { QuizSession } from "@/components/review/quiz-session";
import { ReviewFrame, ReviewRetry } from "@/components/review/review-frame";
import { reviewCard, reviewHeading, reviewSpacing } from "@/components/review/review-layout";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { buttonClassNames } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { loadSession, sessionMastery, toPublicSession } from "@/lib/quiz/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function QuizSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { sessionId } = await params;
  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  let session = null;
  let failed = false;
  try {
    const doc = await loadSession(user._id, sessionId);
    session = doc ? toPublicSession(doc, await sessionMastery(user._id, doc)) : null;
  } catch (error) {
    console.error("Quiz session could not be loaded.", error);
    failed = true;
  }

  if (session && (session.questions.length || session.status === "completed")) {
    return <QuizSession key={session.id} initial={session} firstName={firstName} />;
  }

  return <ReviewFrame skeleton={<PageLoadingSkeleton variant="quiz" reviewUnavailable />}
    navigation={<LearnerNavigation items={[{ label: "Review", href: "/review" }, { label: "Quiz session" }]} back={{ label: "Review", href: "/review" }} />}
    hero={<AbiiPageHero variant="quiz-session" headingId="quiz-load-hero" eyebrow={<p>One question at a time</p>}
      title={<h1 className="abii-hero-heading">Let’s put your knowledge to the <span className="abii-hero-emphasis">test!</span></h1>}
      description={<p>Take your time and trust what you’ve learned.</p>} mascotSrc="/dashboard-hero/review.png" mascotAlt="" priority animateEntrance={false} />}>
    <section role="alert" className={reviewCard}>
      <h2 className={reviewHeading}>{failed ? "This review session could not be loaded." : "This review session has expired or couldn’t be found."}</h2>
      <p className="mt-2 text-sm text-muted">Submitted answers remain in your study history.</p>
      <div className={`${reviewSpacing.heading} flex flex-wrap ${reviewSpacing.buttons}`}>
        {failed && <ReviewRetry />}
        <Link href="/review/setup" className={buttonClassNames({ variant: failed ? "outline" : "primary", className: failed ? undefined : reviewSpacing.primary })}>Start a new review</Link>
        <Link href="/review" className={buttonClassNames({ variant: "ghost" })}>Back to Review</Link>
      </div>
    </section>
  </ReviewFrame>;
}
