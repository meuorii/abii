import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { formatReviewCardCount, getDashboardReviewPresentation, summarizeDashboardReviews } from "../lib/dashboard/review-presentation";

const now = new Date("2026-12-06T00:00:00Z");

test("due categories reconcile with the count and the review routes remain valid", () => {
  const one = getDashboardReviewPresentation(summarizeDashboardReviews([undefined], now));
  assert.equal(one.state, "due");
  assert.equal(one.count, 1);
  assert.equal(one.countLabel, "Card due");
  assert.deepEqual(one.actions, [
    { label: "Start Due Review", href: "/review/setup?reviewFilter=due", variant: "primary" },
    { label: "Custom Review", href: "/review/setup", variant: "ghost" },
  ]);

  const due = { nextReviewAt: now };
  const summary = summarizeDashboardReviews([undefined, { ...due, result: "correct" }, { ...due, result: "wrong" }, {}, { ...due }, { nextReviewAt: "invalid" }, { nextReviewAt: "2026-12-07" }], now);
  assert.deepEqual(summary, { totalCards: 7, dueCount: 5, categories: { new: 1, scheduled: 1, practice: 1, unclassified: 2 } });
  assert.equal(Object.values(summary.categories).reduce((sum, count) => sum + count, 0), summary.dueCount);
  assert.equal(getDashboardReviewPresentation(summary).countLabel, "Cards due");
  assert.deepEqual([0, 1, 5, 1000].map(formatReviewCardCount), ["0 cards", "1 card", "5 cards", "1,000 cards"]);
});

test("caught-up, empty, and unavailable reviews each have accurate counts and actions", () => {
  const caughtUp = getDashboardReviewPresentation(summarizeDashboardReviews([{ nextReviewAt: "2026-12-07" }], now));
  assert.equal(caughtUp.state, "caught-up");
  assert.equal(caughtUp.count, 0);
  assert.deepEqual(caughtUp.actions, [{ label: "Custom Review", href: "/review/setup", variant: "primary" }]);

  const empty = getDashboardReviewPresentation(summarizeDashboardReviews([], now));
  assert.equal(empty.state, "empty");
  assert.equal(empty.count, 0);
  assert.equal(empty.countLabel, "Flashcards");
  assert.deepEqual(empty.actions, [{ label: "Add Study Materials", href: "/subjects", variant: "primary" }]);

  const unavailable = getDashboardReviewPresentation(null);
  assert.equal(unavailable.state, "unavailable");
  assert.equal(unavailable.count, null);
  assert.deepEqual(unavailable.actions, []);
});

test("Dashboard preserves independent review/calendar results and only the approved sections", async () => {
  const [page, overview, panels, layout, calendar] = await Promise.all([
    readFile("app/(authenticated)/dashboard/page.tsx", "utf8"),
    readFile("components/dashboard/dashboard-overview.tsx", "utf8"),
    readFile("components/dashboard/dashboard-review-panels.tsx", "utf8"),
    readFile("components/dashboard/dashboard-layout.ts", "utf8"),
    readFile("components/dashboard/study-calendar.tsx", "utf8"),
  ]);
  assert.match(page, /Promise\.allSettled/);
  assert.match(page, /review\.status === "fulfilled" \? review\.value : null/);
  assert.match(page, /calendar\.status === "fulfilled"/);
  assert.doesNotMatch(page, /getSubjectMastery|Subject\.find/);
  assert.match(overview, /<AbiiPageHero[\s\S]*<TodayReview[\s\S]*<StudyCalendar/);
  assert.doesNotMatch(overview, /LearnerStatCard|FeaturedBadges|MasteryProgressBar/);
  assert.match(panels, /retryDashboardReview/);
  assert.match(panels, /unclassified due/);
  assert.doesNotMatch(panels, /ReviewReminderMascot|rounded-xl bg-secondary-surface/);
  assert.doesNotMatch(panels, /text-muted!/);
  assert.match(layout, /dashboardReviewBodyClass = "mt-8 [^"]*xl:mt-9/);
  assert.match(layout, /dashboardReviewCountClass = "[^"]*md:text-\[64px\][^"]*xl:text-\[76px\]/);
  assert.match(layout, /dashboardReviewActionsClass = "[^"]*self-end/);
  assert.match(panels, /className=\{dashboardReviewStructureClass\}/);
  assert.match(overview, /sharedTriggerActive: paired === true/);
  assert.match(layout, /xl:@min-\[650px\]\/dashboard:grid-cols-12/);
  assert.match(layout, /\/dashboard:col-span-4/);
  assert.match(layout, /\/dashboard:col-span-8/);
  assert.match(calendar, /controller\.current\?\.abort\(\)/);
  assert.match(calendar, /if \(next\.signal\.aborted\) return/);
  assert.match(calendar, /if \(!next\.signal\.aborted\) setRequest/);
  assert.match(calendar, /useState\(seed\)/);
  assert.match(calendar, /STUDY_CALENDAR_WEEKDAYS\.map/);
  assert.match(calendar, /className=\{dashboardCalendarFooterClass\}/);
  assert.match(calendar, /animateInitial=\{false\} animateUpdates=\{false\}/);
});
