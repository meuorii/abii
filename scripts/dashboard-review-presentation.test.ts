import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { formatReviewCardCount, getDashboardReviewPresentation, summarizeDashboardReviews } from "../lib/dashboard/review-presentation";

const now = new Date("2026-12-06T00:00:00Z");

test("due categories reconcile with the count and the review routes remain valid", () => {
  const one = getDashboardReviewPresentation(summarizeDashboardReviews([undefined], now));
  assert.equal(one.state, "due");
  assert.equal(one.count, 1);
  assert.equal(one.countUnit, "card");
  assert.equal(one.countPhrase, "due for review");
  assert.deepEqual(one.actions, [
    { label: "Start Due Review", href: "/review/setup?reviewFilter=due", variant: "primary" },
    { label: "Custom Review", href: "/review/setup", variant: "ghost" },
  ]);

  const due = { nextReviewAt: now };
  const summary = summarizeDashboardReviews([undefined, { ...due, result: "correct" }, { ...due, result: "wrong" }, {}, { ...due }, { nextReviewAt: "invalid" }, { nextReviewAt: "2026-12-07" }], now);
  assert.deepEqual(summary, { totalCards: 7, dueCount: 5, categories: { new: 1, scheduled: 1, practice: 1, unclassified: 2 } });
  assert.equal(Object.values(summary.categories).reduce((sum, count) => sum + count, 0), summary.dueCount);
  assert.equal(getDashboardReviewPresentation(summary).countUnit, "cards");
  assert.deepEqual([0, 1, 5, 1000].map(formatReviewCardCount), ["0 cards", "1 card", "5 cards", "1,000 cards"]);
});

test("caught-up, empty, and unavailable reviews each have accurate counts and actions", () => {
  const caughtUp = getDashboardReviewPresentation(summarizeDashboardReviews([{ nextReviewAt: "2026-12-07" }], now));
  assert.equal(caughtUp.state, "caught-up");
  assert.equal(caughtUp.count, 0);
  assert.equal(caughtUp.countUnit, "cards");
  assert.equal(caughtUp.countPhrase, "due for review");
  assert.equal(caughtUp.message, "You’re all caught up.");
  assert.deepEqual(caughtUp.actions, [{ label: "Custom Review", href: "/review/setup", variant: "primary" }]);

  const empty = getDashboardReviewPresentation(summarizeDashboardReviews([], now));
  assert.equal(empty.state, "empty");
  assert.equal(empty.count, 0);
  assert.equal(empty.countUnit, "flashcards");
  assert.equal(empty.countPhrase, null);
  assert.equal(empty.message, "Add flashcards to start your first review.");
  assert.deepEqual(empty.actions, [{ label: "Add Study Materials", href: "/subjects", variant: "primary" }]);

  const unavailable = getDashboardReviewPresentation(null);
  assert.equal(unavailable.state, "unavailable");
  assert.equal(unavailable.count, null);
  assert.equal(unavailable.message, "Today’s review couldn’t load.");
  assert.deepEqual(unavailable.actions, []);
});

test("Dashboard preserves independent review/calendar results and only the approved sections", async () => {
  const [page, overview, panels, layout, calendar, skeleton] = await Promise.all([
    readFile("app/(authenticated)/dashboard/page.tsx", "utf8"),
    readFile("components/dashboard/dashboard-overview.tsx", "utf8"),
    readFile("components/dashboard/dashboard-review-panels.tsx", "utf8"),
    readFile("components/dashboard/dashboard-layout.ts", "utf8"),
    readFile("components/dashboard/study-calendar.tsx", "utf8"),
    readFile("components/dashboard/dashboard-review-calendar-skeleton.tsx", "utf8"),
  ]);
  assert.match(page, /Promise\.allSettled/);
  assert.match(page, /review\.status === "fulfilled" \? review\.value : null/);
  assert.match(page, /calendar\.status === "fulfilled"/);
  assert.doesNotMatch(page, /getSubjectMastery|Subject\.find/);
  assert.match(overview, /<AbiiPageHero[\s\S]*<TodayReview[\s\S]*<StudyCalendar/);
  assert.doesNotMatch(overview, /LearnerStatCard|FeaturedBadges|MasteryProgressBar/);
  assert.match(panels, /retryDashboardReview/);
  assert.match(panels, /unclassified due/);
  assert.doesNotMatch(panels, /ReviewReminderMascot|LearnerStatCard/);
  assert.doesNotMatch(panels, /text-muted!/);
  assert.match(layout, /dashboardReviewFocusClass = [^\n]*bg-surface/);
  assert.match(layout, /dashboardReviewBreakdownClass = [^\n]*bg-surface/);
  assert.match(layout, /dashboardReviewCountClass = "[^"]*text-\[56px\][^"]*tabular-nums[^"]*md:text-\[64px\] xl:text-\[72px\]/);
  assert.match(layout, /dashboardReviewNumberClass = "[^"]*flex-wrap items-baseline gap-x-2[^"]*xl:gap-x-2\.5/);
  assert.match(layout, /dashboardReviewStatementClass = "[^"]*gap-1\.5 md:gap-2/);
  assert.match(panels, /<p className=\{dashboardReviewStatementClass\}>[\s\S]*?className=\{dashboardReviewNumberClass\}[\s\S]*?review\.count\?\.toLocaleString\("en-US"\) \?\? "—"[\s\S]*?review\.countUnit[\s\S]*?dashboardReviewCountPhraseClass\}>\{review\.countPhrase\}/);
  assert.match(skeleton, /className=\{dashboardReviewStatementClass\}[\s\S]*?className=\{dashboardReviewNumberClass\}[\s\S]*?dashboardReviewCountClass[\s\S]*?dashboardReviewCountUnitClass[\s\S]*?dashboardReviewCountPhraseClass/);
  assert.match(layout, /dashboardReviewBreakdownClass = [^\n]*gap-5 bg-surface md:gap-6 xl:gap-7/);
  assert.match(layout, /dashboardReviewMetadataClass = "[^"]*grid-cols-3[^"]*gap-x-3 gap-y-2[^"]*text-left md:gap-x-4 md:gap-y-2\.5 xl:gap-y-3/);
  assert.match(layout, /dashboardReviewMeasureClass = "[^"]*flex-wrap items-baseline[^"]*gap-x-1[^"]*md:gap-x-1\.5/);
  assert.match(layout, /dashboardReviewValueClass = "[^"]*text-\[28px\][^"]*tabular-nums md:text-\[32px\] xl:text-\[40px\]/);
  assert.match(panels, /className=\{dashboardHeadingClass\}>Review Breakdown/);
  assert.match(panels, /<dt className=\{dashboardReviewLabelClass\}>\{label\}[\s\S]*?<dd className=\{dashboardReviewMeasureClass\}>[\s\S]*?className=\{dashboardReviewValueClass\}>\{value\}[\s\S]*?className=\{dashboardReviewUnitClass\}>\{unit\}/);
  assert.match(skeleton, /className=\{dashboardReviewCategoryClass\}[\s\S]*?dashboardReviewLabelClass[\s\S]*?className=\{dashboardReviewMeasureClass\}[\s\S]*?dashboardReviewValueClass[\s\S]*?dashboardReviewUnitClass/);
  assert.match(layout, /dashboardCalendarSectionClass = "[^"]*border-t border-border/);
  assert.match(panels, /const breakdown = review.state === "due" \? data\?\.categories : undefined/);
  assert.match(panels, /className=\{dashboardReviewNumberClass\}[\s\S]*?className=\{dashboardReviewActionsClass\}[\s\S]*?\{breakdown &&[\s\S]*?className=\{dashboardReviewBreakdownClass\}[\s\S]*?>Review Breakdown<\/[\s\S]*?className=\{dashboardReviewMetadataClass\}/);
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
