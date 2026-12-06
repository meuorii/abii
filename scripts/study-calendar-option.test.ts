import assert from "node:assert/strict";
import { test } from "node:test";
import { init, use as registerCharts } from "echarts/core";
import { CustomChart } from "echarts/charts";
import { CalendarComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { buildStudyCalendarOption } from "../components/charts/study-calendar-option";
import { calculateStudyCalendarPopoverPlacement, fitStudyCalendar, isVisibleStudyDate, studyCalendarCellRect, studyCalendarGrid, studyCalendarNavigationBounds, studyCalendarRange } from "../lib/progress/study-calendar";

registerCharts([CustomChart, CalendarComponent, SVGRenderer]);

test("ECharts renders square cells with the same centers as the selection overlay", () => {
  const today = "2026-12-06";
  const month = "2026-12";
  const range = { month, ...studyCalendarRange(month, "2026-12", today) };
  const geometry = fitStudyCalendar(range, 280);
  const counts = { "2026-12-01": 1, "2026-12-02": 2, "2026-12-03": 4, [today]: 5, "2026-12-07": 9 };
  const chart = init(null, undefined, { renderer: "svg", ssr: true, width: geometry.width, height: geometry.height });
  try {
    const option = buildStudyCalendarOption(geometry, counts);
    chart.setOption(option, { notMerge: true });
    const days = studyCalendarGrid(geometry.start, geometry.end).days;
    assert.ok(Array.isArray(option.series));
    const cells = option.series[0].data;
    assert.deepEqual(cells, days.map(({ date }) => [date, counts[date as keyof typeof counts] ?? 0]));
    assert.equal(days.at(-1)?.date, today);
    assert.equal(option.visualMap, undefined);
    for (const { date, week, weekday } of days) {
      const pixel = chart.convertToPixel({ seriesIndex: 0 }, date);
      assert.ok(Array.isArray(pixel));
      const cell = studyCalendarCellRect({ week, weekday }, geometry);
      assert.ok(Math.abs(cell.left + cell.width / 2 - pixel[0]) < 1e-9);
      assert.ok(Math.abs(cell.top + cell.height / 2 - pixel[1]) < 1e-9);
      assert.equal(cell.width, cell.height);
    }
    const svg = chart.renderToSVGString().toUpperCase();
    for (const color of ["#FFF9FC", "#FFE8EF", "#FBC9D9", "#F9A2BD", "#F8769C"]) assert.ok(svg.includes(color), color);
    chart.setOption(buildStudyCalendarOption(geometry, {}), { notMerge: true });
    assert.doesNotMatch(chart.renderToSVGString(), /#F8769C/i);
  } finally {
    chart.dispose();
  }
});

test("ECharts and the grid both put Saturday last and Sunday first at date boundaries", () => {
  for (const [start, saturday, sunday, end, sundayWeek] of [
    ["2022-12-01", "2022-12-31", "2023-01-01", "2023-01-03", 5],
    ["2024-02-01", "2024-03-02", "2024-03-03", "2024-03-04", 5],
    ["2024-11-01", "2024-11-30", "2024-12-01", "2024-12-02", 5],
  ] as const) {
    const geometry = fitStudyCalendar({ start, month: end.slice(0, 7), end }, 410);
    const { days } = studyCalendarGrid(geometry.start, geometry.end);
    assert.deepEqual(days.find(({ date }) => date === saturday), { date: saturday, week: sundayWeek - 1, weekday: 6 });
    assert.deepEqual(days.find(({ date }) => date === sunday), { date: sunday, week: sundayWeek, weekday: 0 });
    const chart = init(null, undefined, { renderer: "svg", ssr: true, width: geometry.width, height: geometry.height });
    try {
      chart.setOption(buildStudyCalendarOption(geometry, {}));
      const saturdayPoint = chart.convertToPixel({ seriesIndex: 0 }, saturday);
      const sundayPoint = chart.convertToPixel({ seriesIndex: 0 }, sunday);
      assert.ok(Array.isArray(saturdayPoint) && Array.isArray(sundayPoint));
      assert.ok(Math.abs(saturdayPoint[1] - sundayPoint[1] - 6 * geometry.pitch) < 1e-9);
      assert.ok(Math.abs(sundayPoint[0] - saturdayPoint[0] - geometry.pitch) < 1e-9);
    } finally {
      chart.dispose();
    }
  }
});

test("calendar navigation starts in January of the account creation year", () => {
  assert.deepEqual(studyCalendarNavigationBounds(new Date("2025-12-31T20:00:00Z"), "2026-12-04", "Asia/Manila"), { earliestMonth: "2026-01", latestMonth: "2026-12" });
  for (const month of ["2026-13", "2026-02", "2025-12"]) {
    assert.throws(() => studyCalendarRange(month, "2026-01", "2026-01-02"), RangeError);
  }
  const current = studyCalendarRange("2026-01", "2026-01", "2026-01-02");
  assert.deepEqual(current, { start: "2026-01-01", end: "2026-01-03" });
  assert.equal(isVisibleStudyDate("2026-01-02", current), true);
  assert.equal(isVisibleStudyDate("2026-01-03", current), false);
  assert.equal(isVisibleStudyDate("2025-12-31", current), false);
});

test("date popover follows the cell, centers its pointer, and flips or clamps at viewport edges", () => {
  const above = calculateStudyCalendarPopoverPlacement({ left: 4, top: 200, right: 14, bottom: 210, width: 10, height: 10 }, { width: 320, height: 640 }, { width: 232, height: 130 });
  assert.equal(above.placement, "above");
  assert.ok(above.left >= 8);
  assert.ok(Math.abs(above.left + above.pointerLeft - 9) <= 8);
  const below = calculateStudyCalendarPopoverPlacement({ left: 150, top: 30, right: 160, bottom: 40, width: 10, height: 10 }, { width: 320, height: 640 }, { width: 232, height: 130 });
  assert.equal(below.placement, "below");
  assert.equal(below.pointerLeft, 116);
  const narrow = calculateStudyCalendarPopoverPlacement({ left: 150, top: 250, right: 160, bottom: 260, width: 10, height: 10 }, { width: 180, height: 360 }, { width: 240, height: 120 });
  assert.equal(narrow.width, 164);
});
