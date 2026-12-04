import assert from "node:assert/strict";
import { test } from "node:test";
import { init, use as registerCharts } from "echarts/core";
import { HeatmapChart } from "echarts/charts";
import { CalendarComponent, VisualMapComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { buildStudyCalendarOption } from "../components/charts/study-calendar-option";
import { studyCalendarRange, type StudyCalendarData } from "../lib/progress/study-calendar";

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
    for (const [data, selected] of [[current, ""], [current, today], [empty, ""], [current, ""]] as const) {
      const option = buildStudyCalendarOption(data, selected);
      chart.setOption(option, { notMerge: true });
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
          assert.equal(count, typeof day === "string" && day <= today ? (data.counts[day] ?? 0) : 0);
        }
      }
      assert.match(chart.renderToSVGString(), /<svg/);
    }
  } finally {
    chart.dispose();
  }
});
