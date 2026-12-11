"use client";

import { queueFilterStrip, queueGroupRow, reviewSpacing } from "./review-layout";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";

import type { DueReviewCategory } from "@/lib/quiz/schedule";
export type DueReviewQueueCard = {
  id: string;
  question: string;
  subjectId: string;
  subjectName: string;
  topicId: string | null;
  topicName: string | null;
  category: DueReviewCategory;
};

type FilterCategory = Exclude<DueReviewCategory, "unclassified">;
type Props = {
  cards: DueReviewQueueCard[];
  totalCards: number;
  scheduleIssueCount: number;
  loadFailed: boolean;
};

const categoryLabels: Record<FilterCategory, string> = {
  new: "New Cards",
  scheduled: "Scheduled Review",
  practice: "Needs Practice",
};

const categoryReasons: Record<DueReviewCategory, string> = {
  new: "Ready for a first practice",
  scheduled: "Due after a correct answer (24-hour schedule)",
  practice: "Ready sooner after an incorrect answer (10-minute schedule)",
  unclassified: "Due, but the previous result or schedule is unavailable",
};

const filterOptions: Array<{ value: FilterCategory | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "scheduled", label: "Scheduled Review" },
  { value: "practice", label: "Needs Practice" },
];
export function DueReviewQueue({ cards, totalCards, scheduleIssueCount, loadFailed }: Props) {
  const [filter, setFilter] = useState<FilterCategory | "all">("all");
  const counts = useMemo(() => ({
    new: cards.filter((card) => card.category === "new").length,
    scheduled: cards.filter((card) => card.category === "scheduled").length,
    practice: cards.filter((card) => card.category === "practice").length,
    unclassified: cards.filter((card) => card.category === "unclassified").length,
  }), [cards]);
  const filteredCards = useMemo(() => filter === "all" ? cards : cards.filter((card) => card.category === filter), [cards, filter]);
  const groups = useMemo(() => {
    const grouped = new Map<string, { subjectId: string; subjectName: string; topicId: string | null; topicName: string; cards: DueReviewQueueCard[] }>();
    for (const card of filteredCards) {
      const key = `${card.subjectId}:${card.topicId ?? "no-topic"}`;
      const group = grouped.get(key) ?? {
        subjectId: card.subjectId,
        subjectName: card.subjectName,
        topicId: card.topicId,
        topicName: card.topicName ?? "Cards without a topic",
        cards: [],
      };
      group.cards.push(card);
      grouped.set(key, group);
    }
    return [...grouped.values()].sort((a, b) => a.subjectName.localeCompare(b.subjectName) || a.topicName.localeCompare(b.topicName));
  }, [filteredCards]);

  return <section aria-label="Due Review Queue" className={`min-w-0 ${reviewSpacing.insetTop} ${reviewSpacing.stack}`}>
    {loadFailed ? <div role="alert" className={`rounded-xl bg-background text-sm text-muted ${reviewSpacing.panel}`}>Your due review data couldn’t load. Try refreshing the page. No study data was changed.</div>
      : <>
        <div className={`${queueFilterStrip} overflow-x-auto`} role="group" aria-label="Filter due cards by category">
          {filterOptions.map((option) => { const count = option.value === "all" ? cards.length : counts[option.value]; return <Button key={option.value} type="button" variant={filter === option.value ? "secondary" : "outline"} size="sm" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)} className="min-h-11 shrink-0 justify-between whitespace-nowrap rounded-xl px-3 text-xs @[38rem]:flex-1"><span>{option.label}</span><span className="tabular-nums">{count}</span></Button>; })}
        </div>
        <p className="sr-only" aria-live="polite">Showing {filter === "all" ? cards.length : filteredCards.length} of {cards.length} due cards.</p>

        {counts.unclassified > 0 && <p role="status" className="rounded-xl border border-border bg-background px-3 py-2 text-xs leading-5 text-muted">{counts.unclassified} due {counts.unclassified === 1 ? "card has" : "cards have"} incomplete review details, so {counts.unclassified === 1 ? "its reason is" : "their reasons are"} listed as unclassified.</p>}
        {scheduleIssueCount > 0 && <p role="status" className="rounded-xl border border-border bg-background px-3 py-2 text-xs leading-5 text-muted">{scheduleIssueCount} {scheduleIssueCount === 1 ? "card has" : "cards have"} incomplete schedule data and {scheduleIssueCount === 1 ? "is" : "are"} not included in the current due total.</p>}

        {cards.length > 0 ? groups.length ? <div className="divide-y divide-border" aria-label="Due flashcards grouped by subject and topic">
          {groups.map((group) => <details key={`${group.subjectId}:${group.topicId ?? "no-topic"}`} className="group min-w-0 py-1">
            <summary className={`${queueGroupRow} cursor-pointer list-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover [&::-webkit-details-marker]:hidden`}>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><span className="block text-xs text-muted">{group.subjectName}</span><span className="mt-2 block text-sm font-semibold text-foreground">{group.topicName}</span></span>
              <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-muted tabular-nums">{group.cards.length} due</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className={`mt-2 border-t border-border ${reviewSpacing.insetTop} ${reviewSpacing.answers}`}>
              {group.cards.map((card, index) => <li key={card.id} className={`flex min-w-0 gap-3 rounded-xl bg-background ${reviewSpacing.panel}`}>
                <span aria-hidden="true" className="shrink-0 text-xs font-semibold tabular-nums text-muted">{index + 1}.</span>
                <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap break-words text-sm font-medium leading-5 text-foreground">{card.question}</p>
                <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-muted"><CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{categoryReasons[card.category]}</span></p>
                </div>
              </li>)}
            </ul>
            {group.topicId && <Link href={`/review/setup?subjectId=${encodeURIComponent(group.subjectId)}&topicId=${encodeURIComponent(group.topicId)}&reviewFilter=due`} className={`${reviewSpacing.heading} inline-flex min-h-11 w-full items-center justify-center rounded-full border border-border bg-surface px-4 py-2 text-center text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-surface-hover active:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover sm:w-auto`}>Review Due Cards in Topic</Link>}
          </details>)}
        </div> : <p role="status" className="rounded-xl bg-background p-4 text-sm text-muted">{filter === "all" ? "There are no due cards to show." : `No ${categoryLabels[filter].toLowerCase()} are due right now.`}</p>
          : totalCards === 0 ? <div className={`flex flex-col items-center rounded-xl bg-background text-center sm:flex-row sm:text-left ${reviewSpacing.panel} ${reviewSpacing.buttons}`}>
            <p className="min-w-0 flex-1 text-sm leading-5 text-muted">Create flashcards in My Subjects, then return here when you&apos;re ready to review.</p>
            <Link href="/subjects" className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Go to My Subjects</Link>
          </div>
          : scheduleIssueCount > 0 ? <div role="status" className="mt-3 flex min-w-0 items-center gap-3 rounded-xl bg-background p-4">
            <CircleHelp className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /><p className="text-sm leading-5 text-muted">Some review schedules are incomplete, so we can&apos;t confirm that every card is caught up. See the schedule note above.</p>
          </div>
          : <div className="rounded-xl bg-background p-4"><p className="font-semibold">You’re all caught up!</p><p className="mt-1 text-sm text-muted">Your next scheduled reviews will appear here.</p></div>}

        <details className={`rounded-xl border border-border bg-background ${reviewSpacing.panel}`}>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover" aria-controls="due-review-explainer">Why are these cards due?</summary>
          <div id="due-review-explainer" className="mt-2"><p className="text-xs leading-5 text-muted">New flashcards are ready for a first practice. Correct answers are scheduled again in 24 hours; incorrect answers become available after 10 minutes. These review dates are separate from the consecutive-correct mastery rounds inside a quiz.</p><p className="mt-2 text-xs leading-5 text-muted">Due dates and quiz eligibility are separate: Review Setup checks whether each due card supports the selected question type.</p></div>
        </details>
      </>}
  </section>;
}
