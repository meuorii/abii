import { classifyReviewSchedule, type DueReviewCategory, type LatestReviewSchedule } from "../quiz/schedule";

export function summarizeDashboardReviews(records: Iterable<LatestReviewSchedule | undefined>, now: Date) {
  const categories: Record<DueReviewCategory, number> = { new: 0, scheduled: 0, practice: 0, unclassified: 0 };
  let totalCards = 0;
  let dueCount = 0;
  for (const record of records) {
    totalCards += 1;
    const category = classifyReviewSchedule(record, now);
    if (category === "invalid" || category === "later") continue;
    categories[category] += 1;
    dueCount += 1;
  }
  return { totalCards, dueCount, categories };
}

export type DashboardReviewSummary = ReturnType<typeof summarizeDashboardReviews>;

export function formatReviewCardCount(count: number) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "card" : "cards"}`;
}

export const dashboardReviewDuePhrase = "due for review";

export function getDashboardReviewPresentation(data: DashboardReviewSummary | null) {
  if (!data) return {
    state: "unavailable", count: null, countUnit: "cards", countPhrase: dashboardReviewDuePhrase,
    message: "Today’s review couldn’t load.", actions: [],
  } as const;
  if (data.dueCount > 0) return {
    state: "due", count: data.dueCount, countUnit: data.dueCount === 1 ? "card" : "cards", countPhrase: dashboardReviewDuePhrase,
    message: null, actions: [
      { label: "Start Due Review", href: "/review/setup?reviewFilter=due", variant: "primary" },
      { label: "Custom Review", href: "/review/setup", variant: "ghost" },
    ],
  } as const;
  if (data.totalCards > 0) return {
    state: "caught-up", count: 0, countUnit: "cards", countPhrase: dashboardReviewDuePhrase, message: "You’re all caught up.",
    actions: [{ label: "Custom Review", href: "/review/setup", variant: "primary" }],
  } as const;
  return {
    state: "empty", count: 0, countUnit: "flashcards", countPhrase: null, message: "Add flashcards to start your first review.",
    actions: [{ label: "Add Study Materials", href: "/subjects", variant: "primary" }],
  } as const;
}
