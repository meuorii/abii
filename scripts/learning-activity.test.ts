import assert from "node:assert/strict";
import { test } from "node:test";
import { Types } from "mongoose";
import type { BarSeriesOption, LineSeriesOption } from "echarts";
import { buildCompletionPerformance, buildStudyActivity, groupQuestionResults } from "../components/charts/learning-activity-options";
import { addCalendarDays, getStudyDayWindow } from "../lib/badges/study-day";
import { completionActivity, completionEventsById, completionOwnerFilters, mergeCompletions } from "../lib/progress/analytics";
import { shiftStudyMonth, studyCalendarGrid, studyCalendarRange, studyHeatColors, studyHeatLevel } from "../lib/progress/study-calendar";

test("completion percentages preserve saved question types and zero-width segments", () => {
  const types = ["multiple-choice", "true-false", "enumeration-identification", "identification"] as const;
  const attempts = [
    { question: { type: types[0] }, result: { correct: true } },
    { question: { type: types[1] }, result: { correct: false } },
    ...[true, false, false].map((correct) => ({ question: { type: types[2] }, result: { correct } })),
  ];
  const groups = groupQuestionResults(types, attempts);
  assert.deepEqual(groups.map(({ type }) => type), types.slice(0, 3));
  const option = buildCompletionPerformance(groups.map((row) => ({ ...row, label: row.type })));
  const [correct, incorrect] = option.series as BarSeriesOption[];
  const values = (series: BarSeriesOption) => (series.data as { value: number }[]).map(({ value }) => value);
  assert.equal(correct.stack, incorrect.stack);
  assert.deepEqual(values(correct).slice(0, 2), [100, 0]);
  assert.deepEqual(values(incorrect).slice(0, 2), [0, 100]);
  assert.deepEqual(values(correct).map((value, index) => value + values(incorrect)[index]), [100, 100, 100]);
  assert.deepEqual(values((buildCompletionPerformance([{ label: "Empty", count: 0, correct: 0 }]).series as BarSeriesOption[])[0]), []);
});

test("calendar windows roll across years, keep leap day, and use fixed intensity thresholds", () => {
  assert.equal(shiftStudyMonth("2026-01", -1), "2025-12");
  assert.deepEqual(studyCalendarRange("2026-01", "2024-01", "2026-12-06"), { start: "2025-02-01", end: "2026-02-01" });
  const leap = studyCalendarRange("2024-03", "2024-01", "2024-04-01");
  const grid = studyCalendarGrid(leap.start, leap.end);
  assert.equal(grid.days.length, 91);
  assert.deepEqual(grid.days.find(({ date }) => date === "2024-02-29"), { date: "2024-02-29", week: 8, weekday: 4 });
  assert.equal(grid.weeks, 14);
  assert.equal(studyCalendarGrid("2026-10-01", "2027-01-01").weeks, 14);
  for (const month of ["2024-00", "2024-13", "2024-2", "2023-12", "2024-04"]) {
    assert.throws(() => studyCalendarRange(month, "2024-01", "2024-03-31"), RangeError);
  }
  assert.deepEqual([0, 1, 2, 3, 4, 5, 80].map(studyHeatLevel), [0, 1, 2, 3, 3, 4, 4]);
  assert.equal(studyHeatColors.at(-1), "#F8769C");
});

test("completion activity deduplicates sources, prefers durable dates, and uses local midnight", () => {
  const owner = new Types.ObjectId();
  const retainedId = new Types.ObjectId();
  const durableOnly = new Types.ObjectId();
  const retainedOnly = new Types.ObjectId();
  const fallback = new Types.ObjectId();
  const zone = "Asia/Manila";
  const day = "2026-01-01";
  const { start, end } = getStudyDayWindow(day, zone);
  const retained = (id: Types.ObjectId) => ({ _id: id, status: "completed", createdAt: start, completedAt: start });
  const events = completionEventsById([
    { idempotencyKey: "quiz-completed:" + retainedId, sessionId: retainedId, occurredAt: new Date(start.getTime() - 1) },
    { idempotencyKey: "quiz-completed:" + durableOnly, occurredAt: start },
    { idempotencyKey: "quiz-completed:" + fallback, occurredAt: new Date(NaN) },
    { idempotencyKey: "quiz-completed:" + retainedOnly, sessionId: owner, occurredAt: end },
  ]);
  const merged = mergeCompletions(events, [retained(retainedId), retained(retainedOnly), retained(fallback)]);
  assert.equal(merged.size, 4);
  assert.deepEqual(Object.fromEntries(completionActivity(merged.values(), start, end, zone)), { [day]: 3 });
  assert.deepEqual(completionOwnerFilters(owner, start), {
    events: { userId: owner, kind: "quiz-completed", sessionStartedAt: { $gt: start } },
    sessions: { userId: owner, status: "completed", createdAt: { $gt: start } },
  });
});

test("study activity totals follow the selected range and retain both unstacked count series", () => {
  const points = Array.from({ length: 90 }, (_, i) => ({ date: addCalendarDays("2026-03-31", i - 89), label: String(i), cards: i, sessions: i % 2 }));
  for (const range of [7, 30, 90]) {
    const { option, data, totals } = buildStudyActivity(points, range);
    assert.equal(data.length, range);
    assert.equal(totals.attempts, (179 - range) * range / 2);
    assert.equal(totals.sessions, Math.ceil(range / 2));
    const series = option.series as LineSeriesOption[];
    assert.deepEqual(series.map(({ type, stack, smooth, lineStyle }) => [type, stack, smooth, lineStyle?.type]), [
      ["line", undefined, false, "solid"], ["line", undefined, false, "dashed"],
    ]);
    assert.deepEqual(series.map(({ data }) => data?.length), [range, range]);
    assert.ok(!Array.isArray(option.yAxis));
  }
});

test("Progress plots real zero days and switches to sparse date labels in narrow charts", () => {
  const points = Array.from({ length: 7 }, (_, index) => ({
    date: addCalendarDays("2026-03-31", index - 6), label: String(index), cards: 0, sessions: 0,
  }));
  const { data, totals, option } = buildStudyActivity(points, 7);
  assert.deepEqual(data, points);
  assert.deepEqual(totals, { attempts: 0, sessions: 0 });
  assert.deepEqual((option.series as LineSeriesOption[]).map((series) => series.data), [Array(7).fill(0), Array(7).fill(0)]);
  assert.equal(option.media?.[0].query?.maxWidth, 420);
  assert.equal(buildStudyActivity([], 7).data.length, 0);
});
