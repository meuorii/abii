import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { Types } from "mongoose";
import { compile } from "tailwindcss";
import * as calendar from "../lib/progress/study-calendar";
import * as schedule from "../lib/quiz/schedule";
import { studyCalendarCompletionPipeline } from "../lib/progress/analytics";
import { studyDayKey } from "../lib/badges/study-day";
import {
  dashboardCalendarColumnClass, dashboardCalendarFullMonthClass, dashboardCalendarHeaderClass, dashboardCalendarHeadingClass,
  dashboardCalendarInspectSizeClass, dashboardCalendarMonthOffset, dashboardCalendarNavButtonClass, dashboardCardClass,
  dashboardCardRevealClass, dashboardGridClass, dashboardReviewActionsClass, dashboardReviewBreakdownClass,
  dashboardReviewColumnClass, dashboardReviewFocusClass, dashboardReviewPairClass, dashboardReviewStackClass,
} from "../components/dashboard/dashboard-layout";
import { watchDashboardArtwork } from "../components/dashboard/dashboard-artwork";

test("Tailwind compiles the workspace and action container breakpoints", async () => {
  const css = await compile("@theme { --breakpoint-md: 48rem; --breakpoint-lg: 64rem; --breakpoint-xl: 80rem; } @tailwind utilities;");
  const output = css.build([dashboardGridClass, dashboardReviewColumnClass, dashboardCalendarColumnClass, dashboardCardClass, dashboardCardRevealClass, dashboardReviewStackClass, dashboardReviewPairClass, dashboardReviewActionsClass, dashboardCalendarHeaderClass].join(" ").split(" "));
  assert.match(output, /@media \(width >= 80rem\)/);
  assert.doesNotMatch(output, /md\\:\\@min[^\n]*grid-cols-12/);
  assert.match(output, /@container dashboard \(width >= 650px\)/);
  assert.match(output, /grid-template-columns: repeat\(12, minmax\(0, 1fr\)\)/);
  assert.match(output, /grid-column: span 4 \/ span 4/);
  assert.match(output, /grid-column: span 8 \/ span 8/);
  assert.match(output, /@container dashboard \(width >= 650px\)[\s\S]*?align-self: stretch/);
  assert.match(output, /@container dashboard \(width >= 650px\)[\s\S]*?grid-template-rows: minmax\(min-content,\s*3fr\) minmax\(min-content,\s*2fr\)/);
  assert.doesNotMatch(output, /align-content: space-between/);
  assert.match(dashboardReviewStackClass, /\bself-start\b/);
  assert.doesNotMatch(dashboardReviewStackClass, /grid-rows|self-stretch/);
  assert.match(dashboardCardClass, /xl:@min-\[650px\]\/dashboard:self-stretch/);
  assert.match(dashboardCardRevealClass, /xl:@min-\[650px\]\/dashboard:grid/);
  assert.match(dashboardCalendarHeaderClass, /xl:@min-\[650px\]\/dashboard:items-start/);
  assert.match(dashboardReviewActionsClass, /flex-wrap/);
  assert.doesNotMatch(dashboardReviewActionsClass, /mt-auto/);
  assert.doesNotMatch(dashboardReviewActionsClass, /flex-col/);
  for (const card of [dashboardCardClass, dashboardReviewFocusClass, dashboardReviewBreakdownClass]) {
    for (const utility of ["rounded-[20px]", "p-5", "md:rounded-3xl", "md:p-6", "xl:p-8"]) {
      assert.ok(card.split(" ").includes(utility), `Expected ${utility} in ${card}`);
    }
    assert.doesNotMatch(card, /\bborder\b|\bh-full\b|\bshadow\b/);
    assert.ok(card.split(" ").includes("bg-surface"));
  }
});

test("compact calendar controls share wrapping rows, touch sizes and month labels with loading", async () => {
  const [layout, calendarSource, skeleton] = await Promise.all([
    readFile("components/dashboard/dashboard-layout.ts", "utf8"),
    readFile("components/dashboard/study-calendar.tsx", "utf8"),
    readFile("components/dashboard/dashboard-review-calendar-skeleton.tsx", "utf8"),
  ]);
  for (const name of ["Header", "Heading", "Nav", "NavButton", "Picker", "ShortMonth", "FullMonth", "Footer", "InspectSize", "InspectVisual", "Legend", "LegendSquare"]) {
    const utility = new RegExp("className=\\{dashboardCalendar" + name + "Class\\b");
    assert.match(calendarSource, utility);
    assert.match(skeleton, utility);
  }
  assert.match(layout, /dashboardCalendarHeaderClass = "[^"]*flex-wrap[^"]*justify-between/);
  assert.doesNotMatch(dashboardCalendarHeaderClass, /\bflex-col\b/);
  assert.match(layout, /dashboardCalendarFooterClass = "[^"]*flex-wrap[^"]*justify-between/);
  assert.match(layout, /dashboardCalendarNavButtonClass = "[^"]*min-h-11[^"]*min-w-11/);
  assert.match(layout, /dashboardCalendarInspectSizeClass = "[^"]*min-h-11/);
  assert.match(layout, /dashboardCalendarInspectVisualClass = "[^"]*h-9/);
  assert.match(calendarSource, /aria-label=\{fullMonth\}/);
  assert.match(calendarSource, /monthNames = \["January", "February"[\s\S]*?"December"\]/);
  assert.match(calendarSource, /<select[\s\S]*?onChange=\{\(event\) => setDate\(event\.target\.value\)\}/);

  const css = await compile("@theme { --breakpoint-md: 48rem; --breakpoint-xl: 80rem; --spacing: 0.25rem; --text-xl: 1.25rem; --color-primary-hover: #ec658d; } @tailwind utilities;");
  const output = css.build([
    dashboardCalendarHeadingClass, dashboardCalendarFullMonthClass, dashboardCalendarNavButtonClass,
    dashboardCalendarInspectSizeClass, "group-has-[:focus-visible]:ring-primary-hover",
  ].join(" ").split(" "));
  assert.match(output, /@container card \(width >= 315px\)/);
  assert.match(output, /@container card \(width >= 361px\)/);
  assert.match(output, /min-height: calc\(var\(--spacing\) \* 11\)/);
  assert.match(output, /:has\([^)]*:focus-visible/);
});

test("month labels stay inside the measured plot, including a partial final month", () => {
  assert.equal(dashboardCalendarMonthOffset(0, 218), 0);
  assert.equal(dashboardCalendarMonthOffset(54, 218), 54);
  assert.equal(dashboardCalendarMonthOffset(209, 218), 182);
  assert.equal(dashboardCalendarMonthOffset(209, 24), 0);
});

test("Dashboard coordinates one inert loading phase and shares an entrance only when paired", async () => {
  const [overview, chart, calendarSource, shell, panels] = await Promise.all([
    readFile("components/dashboard/dashboard-overview.tsx", "utf8"),
    readFile("components/charts/learner-echart.tsx", "utf8"),
    readFile("components/dashboard/study-calendar.tsx", "utf8"),
    readFile("components/app-shell.tsx", "utf8"),
    readFile("components/dashboard/dashboard-review-panels.tsx", "utf8"),
  ]);
  assert.match(overview, /calendarReady && artwork !== "pending" && paired !== null/);
  assert.match(overview, /useState\(initialStudyCalendar.status === "error"\)/);
  assert.match(overview, /setCalendarReady\(true\)/);
  assert.doesNotMatch(overview, /setCalendarReady\(false\)|setTimeout/);
  assert.match(overview, /enabled: ready,[\s\S]*inert: !ready/);
  assert.match(overview, /animateEntrance=\{false\}/);
  assert.match(overview, /artwork === "failed"[^\n]*:hidden/);
  assert.match(overview, /sharedTriggerActive: paired === true/);
  assert.equal(overview.match(/<ScrollReveal \{\.\.\.reveal\}>/g)?.length, 1);
  assert.match(overview, /calendarDelay = initialReview && initialReview.dueCount > 0 \? 0\.24 : 0\.12/);
  assert.match(overview, /<ScrollReveal \{\.\.\.cardReveal\} delay=\{paired \? calendarDelay : 0\}>/);
  assert.match(overview, /<TodayReview[^>]*reveal=\{reveal\}/);
  assert.match(panels, /<ScrollReveal \{\.\.\.reveal\} className=\{revealClass\}>[\s\S]*today-review-heading[\s\S]*<ScrollReveal \{\.\.\.reveal\} className=\{revealClass\} delay=\{reveal.sharedTriggerActive \? 0\.12 : 0\}>[\s\S]*review-breakdown-heading/);
  assert.equal(overview.match(/!ready && <(?:MainPageHeroSkeleton|DashboardReviewSkeleton|DashboardCalendarSkeleton)/g)?.length, 3);
  assert.match(overview, /observer\?\.disconnect\(\)/);
  assert.match(chart, /appliedOption\.current !== currentOption\.current/);
  assert.match(chart, /if \(!initialReady\.current\) \{[\s\S]*ready\.current\?\.\(\)/);
  assert.match(chart, /prefers-reduced-motion/);
  assert.match(calendarSource, /availableWidth > 0 \? fitStudyCalendar\(windowData, availableWidth\)/);
  assert.match(shell, /id="authenticated-main"[\s\S]*pathname === "\/dashboard" \? "\[scrollbar-gutter:stable\]"/);
});

test("artwork readiness handles cached results, load failures and cleanup", () => {
  class Artwork extends EventTarget {
    constructor(public complete: boolean, public naturalWidth: number) { super(); }
  }
  const states: string[] = [];
  const settle = (status: string) => states.push(status);
  watchDashboardArtwork(new Artwork(true, 900), settle)?.();
  watchDashboardArtwork(new Artwork(true, 0), settle)?.();
  watchDashboardArtwork(null, settle);
  const pending = new Artwork(false, 0);
  const cleanup = watchDashboardArtwork(pending, settle);
  assert.deepEqual(states, ["ready", "failed", "failed"]);
  pending.naturalWidth = 900;
  pending.dispatchEvent(new Event("load"));
  cleanup?.();
  pending.dispatchEvent(new Event("error"));
  const missing = new Artwork(false, 0);
  watchDashboardArtwork(missing, settle)?.(); // Cleanup must be safe before a response.
  watchDashboardArtwork(missing, settle);
  missing.dispatchEvent(new Event("error"));
  assert.deepEqual(states, ["ready", "failed", "failed", "ready", "failed"]);
});

test("adaptive calendar uses exact weeks, maximizes months, then sizes square cells", () => {
  assert.deepEqual(calendar.STUDY_CALENDAR_WEEKDAYS, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  assert.deepEqual(calendar.studyCalendarPlaceholderRange("2026-12-06"), { month: "2026-12", start: "2026-07-01", end: "2026-12-07" });
  const data = { month: "2026-12", ...calendar.studyCalendarRange("2026-12", "2024-01", "2026-12-06") };
  assert.equal(data.start, "2026-01-01", "the server retains its twelve-month window");
  const narrow = calendar.fitStudyCalendar(data, 290);
  assert.ok(Math.abs(narrow.width - 290) < 1e-9);
  assert.ok(narrow.cellSize >= 14);
  assert.ok(Math.abs(narrow.pitch - narrow.cellSize - 3) < 1e-9);
  assert.ok(Math.abs(narrow.height - (7 * narrow.cellSize + 6 * 3)) < 1e-9);
  const desktop = calendar.fitStudyCalendar(data, 800);
  assert.equal(desktop.start, "2026-07-01");
  assert.equal(desktop.end, "2026-12-07");
  assert.equal(desktop.weeks, 24);
  assert.equal(desktop.cellSize, (800 - (desktop.weeks - 1) * 3) / desktop.weeks);
  const tablet = calendar.fitStudyCalendar(data, 1050);
  assert.equal(tablet.start, desktop.start);
  assert.ok(tablet.cellSize > 36);
  assert.ok(Math.abs(tablet.width - 1050) < 1e-9);
  assert.ok(Math.abs(tablet.height - (7 * tablet.cellSize + 18)) < 1e-9);
  assert.ok(tablet.weeks > narrow.weeks);
  for (const plotWidth of [214.5, 520, 648.25, 780, 980]) {
    const plot = calendar.fitStudyCalendar(data, plotWidth);
    assert.ok(plot.cellSize >= 14);
    assert.ok(Math.abs(plot.width - plotWidth) < 1e-9);
    const first = calendar.studyCalendarCellRect({ week: 0, weekday: 0 }, plot);
    const diagonal = calendar.studyCalendarCellRect({ week: 1, weekday: 1 }, plot);
    assert.equal(first.width, first.height);
    assert.ok(Math.abs(diagonal.left - first.width - 3) < 1e-9);
    assert.ok(Math.abs(diagonal.top - first.height - 3) < 1e-9);
  }
  const previousMonth = calendar.shiftStudyMonth(narrow.start.slice(0, 7), -1) + "-01";
  assert.ok(calendar.studyCalendarWeeks(previousMonth, data.end) * 17 - 3 > 290);
  const historical = { month: "2024-12", ...calendar.studyCalendarRange("2024-12", "2024-12", "2026-12-06") };
  assert.equal(calendar.fitStudyCalendar(historical, 82).cellSize, 14);
  assert.ok(calendar.fitStudyCalendar(historical, 81).cellSize < 14);
  assert.equal(calendar.fitStudyCalendar(historical, 800).start, "2024-12-01");
  assert.equal(calendar.fitStudyCalendar(historical, 800).end, "2025-01-01");
  const crossYear = { month: "2025-01", ...calendar.studyCalendarRange("2025-01", "2024-01", "2026-12-06") };
  assert.equal(calendar.fitStudyCalendar(crossYear, 800).start, "2024-08-01");
});

test("all-time metrics use unique retained days and preserve yesterday's live streak across windows", () => {
  const today = studyDayKey(new Date("2026-12-05T17:00:00Z"), "Asia/Manila");
  assert.equal(today, "2026-12-06");
  const records = [
    { date: "2024-02-28", count: 2 }, { date: "2024-02-29", count: 1 }, { date: "2024-03-01", count: 1 },
    { date: "2026-12-04", count: 1 }, { date: "2026-12-05", count: 3 }, { date: "2026-12-07", count: 1 },
  ];
  const current = calendar.summarizeStudyCalendar(records, { start: "2026-12-01", end: "2026-12-07" }, today);
  const historical = calendar.summarizeStudyCalendar(records, { start: "2025-01-01", end: "2025-02-01" }, today);
  assert.deepEqual(current.metrics, { studyDays: 5, longestStreak: 3, currentStreak: 2 });
  assert.deepEqual(current.counts, { "2026-12-04": 1, "2026-12-05": 3 });
  assert.deepEqual(historical.metrics, current.metrics);
  assert.deepEqual(historical.counts, {});
  assert.deepEqual(calendar.summarizeStudyCalendar([], { start: today, end: "2026-12-07" }, today).metrics, { studyDays: 0, longestStreak: 0, currentStreak: 0 });
});

test("covered windows reuse the same summary and reject truncated or out-of-bounds data", () => {
  const today = "2026-03-15";
  const earliestMonth = "2026-01";
  const month = "2026-03";
  const metrics = { studyDays: 2, longestStreak: 1, currentStreak: 0 };
  const data = { month, today, earliestMonth, timezone: "UTC", metrics, counts: {}, ...calendar.studyCalendarRange(month, earliestMonth, today) };
  const february = calendar.getCoveredStudyCalendarWindow(data, "2026-02");
  assert.equal(february?.end, "2026-03-01");
  assert.equal(february?.metrics, metrics);
  assert.equal(calendar.getCoveredStudyCalendarWindow(february, month), undefined);
  assert.equal(calendar.getCoveredStudyCalendarWindow(data, "2026-04"), undefined);
  assert.equal(calendar.getCoveredStudyCalendarWindow(data, "2025-12"), undefined);
  assert.equal(calendar.getCoveredStudyCalendarWindow({ ...data, start: "2026-02-01" }, "2026-02"), undefined);

  const december = { ...data, month: "2026-12", today: "2026-12-06", earliestMonth: "2025-01", start: "2026-01-01", end: "2026-12-07" };
  const june = calendar.getCoveredStudyCalendarWindow(december, "2026-06");
  assert.equal(june?.start, "2026-01-01");
  assert.equal(june?.end, "2026-07-01");
  assert.equal(june?.metrics, metrics);
  assert.equal(calendar.getCoveredStudyCalendarWindow(december, "2026-05"), undefined);
});

test("calendar aggregation scopes both sources and deduplicates before filtering future dates", () => {
  const owner = new Types.ObjectId();
  const erasedAt = new Date("2026-02-01");
  const now = new Date("2026-12-06");
  const [events, , , union, dedupe, cutoff, buckets] = studyCalendarCompletionPipeline(owner, erasedAt, "Asia/Manila", now);
  assert.ok("$match" in events);
  assert.equal(events.$match.userId, owner);
  assert.deepEqual(events.$match.sessionStartedAt, { $gt: erasedAt });
  assert.ok("$unionWith" in union && typeof union.$unionWith !== "string");
  assert.deepEqual(union.$unionWith.pipeline?.[0], { $match: {
    userId: owner, status: "completed", createdAt: { $gt: erasedAt }, $expr: { $eq: [{ $type: "$completedAt" }, "date"] },
  } });
  assert.ok("$group" in dedupe);
  assert.equal(dedupe.$group._id, "$completionId");
  assert.deepEqual(cutoff, { $match: { date: { $lte: now } } });
  assert.ok("$group" in buckets);
  assert.deepEqual(buckets.$group._id, { $dateToString: { date: "$date", format: "%Y-%m-%d", timezone: "Asia/Manila" } });
});

test("review queue classification reconciles due categories and excludes invalid schedules", () => {
  const now = new Date("2026-12-06T00:00:00Z");
  const due = { nextReviewAt: now };
  assert.deepEqual([
    undefined, { ...due, result: "correct" }, { ...due, result: "wrong" }, { ...due, result: "legacy" },
    { result: "correct" }, { nextReviewAt: "invalid" }, { nextReviewAt: "2026-12-07" },
  ].map((record) => schedule.classifyReviewSchedule(record, now)), ["new", "scheduled", "practice", "unclassified", "unclassified", "invalid", "later"]);
});
