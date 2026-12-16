"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button, buttonClassNames } from "@/components/ui/button";
import { WorkspaceTabs, CollectionPanel } from "@/components/subjects/workspace-controls";
import type { ActiveQuizSummary } from "@/lib/quiz/types";
import { DueReviewQueue, type DueReviewQueueCard } from "./due-review-queue";
import { ActiveSessions } from "./active-sessions";
import { ReviewFrame } from "./review-frame";
import { practiceGrid, reviewAction, reviewCard, reviewSpacing, reviewHeading } from "./review-layout";

type Practice = { totalCards: number; reviewedToday: number; attempts: number; queue: DueReviewQueueCard[]; scheduleIssueCount: number };
const noSessions: ActiveQuizSummary[] = [];

export function ReviewOverview({ firstName, practice, sessions }: { firstName: string; practice: Practice | null; sessions: ActiveQuizSummary[] | null }) {
  const [tab, setTab] = useState<"queue" | "sessions">("queue");
  const [remaining, setRemaining] = useState<number | null>(null);
  const router = useRouter();
  const due = practice?.queue.length;
  const count = sessions ? remaining ?? sessions.length : null;
  const tabs = [{ id: "queue", label: "Due Review Queue" }, { id: "sessions", label: count === null ? "Continue Learning" : `Continue Learning (${count})` }] as const;
  const hero = <AbiiPageHero variant="review" headingId="review-hero-title" eyebrow={<p>{firstName === "there" ? "Keep going!" : `Keep going, ${firstName}!`}</p>}
    title={<h1 className="abii-hero-heading">A little practice, <span className="abii-hero-emphasis">a little progress.</span></h1>}
    description={<p>Strengthen what you know, one review at a time.</p>} mascotSrc="/dashboard-hero/review.png" mascotAlt="" priority />;
  const queueRows = practice ? new Set(practice.queue.map(card => `${card.subjectId}:${card.topicId ?? ""}`)).size : undefined;
  return <ReviewFrame hero={hero} skeleton={<PageLoadingSkeleton variant="review" queueRows={queueRows} />}>
    <ScrollReveal preset="card" revealOnFocus><section className={reviewCard} aria-labelledby="practice-title">
      <h2 id="practice-title" className={reviewHeading}>Today’s Practice</h2>
      <div className={`${reviewSpacing.heading} ${practiceGrid}`}>
        <div className={`flex min-h-28 flex-col items-start justify-center rounded-2xl bg-secondary-surface ${reviewSpacing.panel}`}>
          <strong className="text-4xl font-semibold leading-none tabular-nums sm:text-5xl">{due ?? "—"}</strong>
          <span className="mt-2 text-sm text-muted">{due === 1 ? "flashcard due" : "flashcards due"}</span>
        </div>
        <div className="min-w-0 self-center">
          <h3 className="text-lg font-semibold">{!practice ? "Practice is unavailable" : !practice.totalCards ? "Your study library is empty" : due ? "Ready for your next review?" : practice.scheduleIssueCount ? "No confirmed cards due" : "You’re all caught up!"}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{!practice ? "Refresh to load your daily review data." : !practice.totalCards ? "Add flashcards to begin reviewing." : due ? "A little practice today makes remembering easier tomorrow." : "Choose a custom review whenever you’re ready."}</p>
          {practice && <p className="mt-2 text-sm tabular-nums text-muted">{practice.reviewedToday} reviewed today · {practice.attempts} answer {practice.attempts === 1 ? "attempt" : "attempts"}</p>}
          <div className={`${reviewSpacing.heading} flex flex-wrap ${reviewSpacing.buttons}`}>
            {!practice ? <Button onClick={() => router.refresh()} className={`${reviewAction} ${reviewSpacing.primary}`}>Try again</Button> : !practice.totalCards ?
              <Link href="/subjects" className={buttonClassNames({ className: `${reviewAction} ${reviewSpacing.primary}` })}>Go to My Subjects</Link> : <>
                {Boolean(due) && <Link href="/review/setup?reviewFilter=due" className={buttonClassNames({ className: `${reviewAction} ${reviewSpacing.primary}` })}>Start Due Review</Link>}
                <Link href="/review/setup" className={buttonClassNames({ variant: due ? "outline" : "primary", className: `${reviewAction} ${reviewSpacing.primary}` })}>Custom Review</Link>
              </>}
          </div>
        </div>
      </div>
    </section></ScrollReveal>
    <ScrollReveal ownership="layout" preset="card" revealOnFocus><section className={reviewCard} aria-labelledby="review-workspace-title">
      <ScrollReveal preset="text" revealOnFocus>
      <h2 id="review-workspace-title" className={reviewHeading}>Your review workspace</h2>
      <div className={reviewSpacing.heading}><WorkspaceTabs tabs={tabs} active={tab} onChange={setTab} /></div>
      </ScrollReveal>
      <CollectionPanel id="queue" active={tab === "queue"}>
        <DueReviewQueue cards={practice?.queue ?? []} totalCards={practice?.totalCards ?? 0} scheduleIssueCount={practice?.scheduleIssueCount ?? 0} loadFailed={!practice} />
      </CollectionPanel>
      <CollectionPanel id="sessions" active={tab === "sessions"}>
        <ActiveSessions sessions={sessions ?? noSessions} loadFailed={!sessions} onCountChange={setRemaining} />
      </CollectionPanel>
    </section></ScrollReveal>
  </ReviewFrame>;
}
