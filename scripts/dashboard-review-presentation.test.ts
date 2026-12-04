import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import * as studyCalendar from "../lib/progress/study-calendar";

const presentationModule = await import("../lib/dashboard/review-presentation").catch(() => null);

function getPresentation(input: { dueCount: number; totalCards: number; loadFailed?: boolean }) {
  assert.equal(typeof presentationModule?.getDashboardReviewPresentation, "function");
  return presentationModule!.getDashboardReviewPresentation(input);
}

test("due review uses accurate singular and plural labels and the existing review destinations", () => {
  const one = getPresentation({ dueCount: 1, totalCards: 3 });
  assert.equal(one.state, "due");
  assert.equal(one.count, 1);
  assert.equal(one.countLabel, "card due");
  assert.deepEqual(one.actions.map(({ label, href, variant }) => ({ label, href, variant })), [
    { label: "Start Due Review", href: "/review/setup?reviewFilter=due", variant: "primary" },
    { label: "Custom Review", href: "/review/setup", variant: "secondary" },
  ]);

  const many = getPresentation({ dueCount: 5, totalCards: 5 });
  if (many.state !== "due") assert.fail("expected due review presentation");
  assert.equal(many.countLabel, "cards due");
});

test("caught-up review keeps the library intact and offers one custom-review action", () => {
  const presentation = getPresentation({ dueCount: 0, totalCards: 8 });
  assert.equal(presentation.state, "caught-up");
  if (presentation.state !== "caught-up") assert.fail("expected caught-up review presentation");
  assert.equal(presentation.headline, "You're all caught up");
  assert.equal(presentation.countLabel, "cards due");
  assert.deepEqual(presentation.actions, [{ label: "Custom Review", href: "/review/setup", variant: "primary" }]);
});

test("empty library offers only the add-materials action", () => {
  const presentation = getPresentation({ dueCount: 0, totalCards: 0 });
  assert.equal(presentation.state, "empty");
  assert.equal(presentation.countLabel, "flashcards");
  assert.deepEqual(presentation.actions, [{ label: "Add Study Materials", href: "/subjects", variant: "primary", icon: "plus" }]);
});

test("unavailable review data stays distinct from caught-up and empty states", () => {
  assert.deepEqual(getPresentation({ dueCount: 0, totalCards: 0, loadFailed: true }), { state: "unavailable" });
});

test("initial calendar result covers its implicit current month and matching explicit month", () => {
  const isInitialCalendarWindowCovered = studyCalendar.isInitialCalendarWindowCovered as unknown as (
    result: { status: "success"; data: { month: string } } | { status: "error" },
    requestedMonth?: string,
  ) => boolean;
  assert.equal(typeof isInitialCalendarWindowCovered, "function");
  const initial = { status: "success" as const, data: { month: "2026-12" } };
  assert.equal(isInitialCalendarWindowCovered(initial), true);
  assert.equal(isInitialCalendarWindowCovered(initial, "2026-12"), true);
  assert.equal(isInitialCalendarWindowCovered(initial, "2026-11"), false);
  assert.equal(isInitialCalendarWindowCovered({ status: "error" }), true);
});

test("Today’s Review uses the full blush panel without mascot columns or placeholders", async () => {
  const root = process.cwd();
  const [panel, skeleton] = await Promise.all([
    readFile(`${root}/components/dashboard/dashboard-review-panels.tsx`, "utf8"),
    readFile(`${root}/components/dashboard/dashboard-review-calendar-skeleton.tsx`, "utf8"),
  ]);
  assert.match(panel, /rounded-xl bg-secondary-surface/);
  assert.doesNotMatch(panel, /ReviewReminderMascot|w-3\/5|w-2\/5/);
  assert.doesNotMatch(skeleton, /ReviewReminderMascot|review-reminder/);
  assert.match(skeleton, /bg-secondary-surface/);
});
