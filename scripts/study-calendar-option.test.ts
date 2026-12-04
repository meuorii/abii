import assert from "node:assert/strict";
import { test } from "node:test";
import { init, use as registerCharts } from "echarts/core";
import { HeatmapChart } from "echarts/charts";
import { CalendarComponent, VisualMapComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { buildStudyCalendarOption } from "../components/charts/study-calendar-option";
import { calculateStudyCalendarPopoverPlacement, studyCalendarCellBounds, studyCalendarNavigationBounds, studyCalendarRange, type StudyCalendarData } from "../lib/progress/study-calendar";

registerCharts([HeatmapChart, CalendarComponent, VisualMapComponent, SVGRenderer]);

test("calendar heatmap renders and retains a hidden count visualMap when options are replaced", () => {
  const today = "2026-12-04";
  const base = { today, timezone: "Asia/Manila", earliestMonth: "2026-01" };
  const current: StudyCalendarData = {
    ...base, month: "2026-12", ...studyCalendarRange("2026-12", base.earliestMonth, "2026-12"),
    counts: { "2026-12-01": 1, "2026-12-02": 2, "2026-12-03": 4, [today]: 5, "2026-12-05": 9 },
  };
  const empty: StudyCalendarData = {
    ...base, month: "2026-11", ...studyCalendarRange("2026-11", base.earliestMonth, "2026-12"), counts: {},
  };
  // ECharts' in-memory SVG renderer requires neither a browser nor a server.
  const chart = init(null, undefined, { renderer: "svg", ssr: true, width: 280, height: 140 });
  try {
    for (const data of [current, empty, current] as const) {
      const option = buildStudyCalendarOption(data);
      chart.setOption(option, { notMerge: true });
      if (data === current) {
        const cellCenter = chart.convertToPixel({ seriesIndex: 0 }, today);
        assert.ok(Array.isArray(cellCenter) && cellCenter.every(Number.isFinite));
      }
      const maps = Array.isArray(option.visualMap) ? option.visualMap : [option.visualMap];
      assert.ok(Array.isArray(option.series) && option.series.length > 0);
      for (const [index, series] of option.series.entries()) {
        assert.equal(series.type, "heatmap");
        if (series.type !== "heatmap") continue;
        assert.equal(series.coordinateSystem, "calendar");
        const map = maps.find((entry) => entry?.seriesIndex === index);
        assert.ok(map && map.type === "piecewise" && "pieces" in map);
        assert.equal(map.show, false);
        assert.equal(map.dimension, 1);
        assert.deepEqual(map.pieces, [
          { value: 0, color: "#FFF9FC" }, { value: 1, color: "#FFE8EF" }, { value: 2, color: "#FBC9D9" },
          { gte: 3, lte: 4, color: "#F9A2BD" }, { gte: 5, color: "#F8769C" },
        ]);
        for (const cell of series.data ?? []) {
          assert.ok(cell && !Array.isArray(cell) && typeof cell === "object" && Array.isArray(cell.value));
          const [day, count] = cell.value;
          assert.equal(typeof day, "string");
          assert.ok(typeof day === "string" && day <= today);
          assert.equal(count, data.counts[day] ?? 0);
        }
      }
      assert.match(chart.renderToSVGString(), /<svg/);
    }
  } finally {
    chart.dispose();
  }
});

test("calendar series omits future dates while keeping its complete coordinate range", () => {
  const data: StudyCalendarData = {
    month: "2026-12", today: "2026-12-04", timezone: "Asia/Manila", earliestMonth: "2026-01",
    ...studyCalendarRange("2026-12", "2026-01", "2026-12"), counts: { "2026-12-04": 2, "2026-12-05": 5 },
  };
  const option = buildStudyCalendarOption(data);
  const seriesOptions = Array.isArray(option.series) ? option.series : option.series ? [option.series] : [];
  const series = seriesOptions[0];
  assert.ok(series && series.type === "heatmap");
  const dates = (series.data ?? []).map((item) => Array.isArray(item) ? item[0] : item && typeof item === "object" && "value" in item && Array.isArray(item.value) ? item.value[0] : undefined);
  assert.ok(dates.includes("2026-12-04"));
  assert.ok(!dates.includes("2026-12-05"));
  assert.equal((option.calendar as { range: [string, string] }).range[1], "2026-12-31");
});

test("calendar navigation starts in January of the account creation year, independent of cleared history", () => {
  assert.deepEqual(studyCalendarNavigationBounds(new Date("2026-10-14T12:00:00Z"), "2026-12-04", "Asia/Manila"), { earliestMonth: "2026-01", latestMonth: "2026-12" });
  assert.deepEqual(studyCalendarNavigationBounds(new Date("2024-02-29T12:00:00Z"), "2026-01-03", "UTC"), { earliestMonth: "2024-01", latestMonth: "2026-01" });
  assert.throws(() => studyCalendarRange("2026-13", "2026-01", "2026-12"), RangeError);
  assert.throws(() => studyCalendarRange("2026-02", "2026-01", "2026-01"), RangeError);
  assert.equal(studyCalendarRange("2026-01", "2026-01", "2026-01").start, "2025-11-01");
});

test("date popover placement follows the cell, shifts its pointer, and flips below when needed", () => {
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

test("calendar cell outline geometry stays square for the measured chart pitch", () => {
  const cell = studyCalendarCellBounds([104, 84], 364, 196, 13);
  assert.equal(cell.width, cell.height);
  assert.deepEqual(cell, { left: 90, top: 70, width: 28, height: 28 });
});
