"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, CalendarClock, Check, ChevronDown, CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DueReviewCategory = "new" | "scheduled" | "practice" | "unclassified";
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

  return <section aria-labelledby="due-review-queue-title" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary-surface text-primary"><CalendarClock className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 id="due-review-queue-title" className="text-base font-bold tracking-tight text-foreground sm:text-lg">Due Review Queue</h2>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-muted">See what needs practice and why it&apos;s ready for review.</p>
        </div>
      </div>
    </div>

    {loadFailed ? <div role="alert" className="mt-4 rounded-xl bg-background p-4 text-sm text-muted">Your due review data couldn’t load. Try refreshing the page. No study data was changed.</div>
      : <>
        <div className="mt-4 grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4" role="group" aria-label="Filter due cards by category">
          {filterOptions.map((option) => { const count = option.value === "all" ? cards.length : counts[option.value]; return <Button key={option.value} type="button" variant={filter === option.value ? "secondary" : "outline"} size="sm" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)} className="min-h-11 min-w-0 justify-between rounded-xl px-3 text-xs"><span>{option.label}</span><span className="tabular-nums">{count}</span></Button>; })}
        </div>
        <p className="sr-only" aria-live="polite">Showing {filter === "all" ? cards.length : filteredCards.length} of {cards.length} due cards.</p>

        {counts.unclassified > 0 && <p role="status" className="mt-3 rounded-xl border border-border bg-background px-3 py-2 text-xs leading-5 text-muted">{counts.unclassified} due {counts.unclassified === 1 ? "card has" : "cards have"} incomplete review details, so {counts.unclassified === 1 ? "its reason is" : "their reasons are"} listed as unclassified.</p>}
        {scheduleIssueCount > 0 && <p role="status" className="mt-3 rounded-xl border border-border bg-background px-3 py-2 text-xs leading-5 text-muted">{scheduleIssueCount} {scheduleIssueCount === 1 ? "card has" : "cards have"} incomplete schedule data and {scheduleIssueCount === 1 ? "is" : "are"} not included in the current due total.</p>}

        {cards.length > 0 ? groups.length ? <div className="mt-3 divide-y divide-border rounded-xl border border-border" aria-label="Due flashcards grouped by subject and topic">
          {groups.map((group) => <details key={`${group.subjectId}:${group.topicId ?? "no-topic"}`} className="group min-w-0 p-3 first:rounded-t-xl last:rounded-b-xl last:border-b-0 sm:p-4">
            <summary className="flex min-w-0 cursor-pointer list-none items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover [&::-webkit-details-marker]:hidden">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary-surface text-primary"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-foreground">{group.topicName}</span><span className="mt-0.5 block break-words text-xs text-muted">{group.subjectName}</span></span>
              <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-muted tabular-nums">{group.cards.length} due</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className="mt-3 space-y-2 border-t border-border pt-3">
              {group.cards.map((card, index) => <li key={card.id} className="flex min-w-0 gap-3 rounded-xl bg-background p-3 sm:p-4">
                <span aria-hidden="true" className="shrink-0 text-xs font-semibold tabular-nums text-muted">{index + 1}.</span>
                <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap break-words text-sm font-medium leading-5 text-foreground">{card.question}</p>
                <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-muted"><CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{categoryReasons[card.category]}</span></p>
                </div>
              </li>)}
            </ul>
            {group.topicId && <Link href={`/review/setup?subjectId=${encodeURIComponent(group.subjectId)}&topicId=${encodeURIComponent(group.topicId)}&reviewFilter=due`} className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-full border border-border bg-surface px-4 py-2 text-center text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover sm:w-auto">Review Due Cards in Topic</Link>}
          </details>)}
        </div> : <p role="status" className="mt-3 rounded-xl bg-background p-4 text-sm text-muted">{filter === "all" ? "There are no due cards to show." : `No ${categoryLabels[filter].toLowerCase()} are due right now.`}</p>
          : totalCards === 0 ? <div className="mt-3 flex flex-col items-center gap-2 rounded-xl bg-background p-4 text-center sm:flex-row sm:text-left">
            <p className="min-w-0 flex-1 text-sm leading-5 text-muted">Create flashcards in My Subjects, then return here when you&apos;re ready to review.</p>
            <Link href="/subjects" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Go to My Subjects</Link>
          </div>
          : scheduleIssueCount > 0 ? <div role="status" className="mt-3 flex min-w-0 items-center gap-3 rounded-xl bg-background p-4">
            <CircleHelp className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /><p className="text-sm leading-5 text-muted">Some review schedules are incomplete, so we can&apos;t confirm that every card is caught up. See the schedule note above.</p>
          </div>
          : <div className="mt-3 flex min-w-0 flex-col items-center gap-3 rounded-xl bg-background p-4 text-center sm:flex-row sm:text-left">
            <Image src="/mascot/complete.png" alt="" width={56} height={56} className="h-14 w-14 shrink-0 object-contain" />
            <div className="min-w-0"><p className="font-semibold text-foreground">You&apos;re all caught up!</p><p className="mt-1 text-sm leading-5 text-muted">Your next scheduled reviews will appear here.</p></div>
            <Check className="ml-auto hidden h-5 w-5 shrink-0 text-primary sm:block" aria-hidden="true" />
          </div>}

        <details className="mt-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <summary className="cursor-pointer text-sm font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover" aria-controls="due-review-explainer">Why are these cards due?</summary>
          <div id="due-review-explainer" className="mt-2"><p className="text-xs leading-5 text-muted">New flashcards are ready for a first practice. Correct answers are scheduled again in 24 hours; incorrect answers become available after 10 minutes. These review dates are separate from the consecutive-correct mastery rounds inside a quiz.</p><p className="mt-2 text-xs leading-5 text-muted">Due dates and quiz eligibility are separate: Review Setup checks whether each due card supports the selected question type.</p></div>
        </details>
      </>}
      <Link href="/subjects" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Continue Learning</Link>
  </section>;
}
