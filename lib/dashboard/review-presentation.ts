export type DashboardReviewAction = {
  label: string;
  href: string;
  variant: "primary" | "secondary";
  icon?: "plus";
};

type DashboardReviewPresentation =
  | { state: "unavailable" }
  | {
      state: "due" | "caught-up" | "empty";
      headline: string;
      count: number;
      countLabel: string;
      supportingCopy: readonly [string, string];
      actions: readonly DashboardReviewAction[];
    };

export function getDashboardReviewPresentation({ dueCount, totalCards, loadFailed = false }: {
  dueCount: number;
  totalCards: number;
  loadFailed?: boolean;
}): DashboardReviewPresentation {
  if (loadFailed) return { state: "unavailable" };
  if (dueCount > 0) {
    return {
      state: "due",
      headline: "A little progress every day",
      count: dueCount,
      countLabel: dueCount === 1 ? "card due" : "cards due",
      supportingCopy: ["Keep your knowledge fresh.", "Let's strengthen your recall today."],
      actions: [
        { label: "Start Due Review", href: "/review/setup?reviewFilter=due", variant: "primary" },
        { label: "Custom Review", href: "/review/setup", variant: "secondary" },
      ],
    };
  }
  if (totalCards > 0) {
    return {
      state: "caught-up",
      headline: "You're all caught up",
      count: 0,
      countLabel: "cards due",
      supportingCopy: ["Great work today!", "Continue learning at your own pace."],
      actions: [{ label: "Custom Review", href: "/review/setup", variant: "primary" }],
    };
  }
  return {
    state: "empty",
    headline: "Your learning journey",
    count: 0,
    countLabel: "flashcards",
    supportingCopy: ["Create your study materials.", "Begin your first review."],
    actions: [{ label: "Add Study Materials", href: "/subjects", variant: "primary", icon: "plus" }],
  };
}
