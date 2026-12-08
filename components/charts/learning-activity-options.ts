import type { BarSeriesOption, EChartsOption } from "echarts";
import { learnerChartColors as colors } from "./learner-chart-colors";
import { learnerChartTooltip } from "./learner-chart-tooltip";

export type ActivityPoint = { date: string; label: string; cards: number; sessions: number };

export function formatStudyDate(day: string, options: Intl.DateTimeFormatOptions = { dateStyle: "long" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
}

export function buildStudyActivity(points: readonly ActivityPoint[], range: number) {
  const data = points.slice(-range);
  const totals = data.reduce((sum, day) => ({
    attempts: sum.attempts + day.cards,
    sessions: sum.sessions + day.sessions,
  }), { attempts: 0, sessions: 0 });
  const interval = range === 7 ? 0 : range === 30 ? 5 : 14;
  const axisLabels = (narrow: boolean) => ({
    interval: narrow ? range === 7 ? 1 : range === 30 ? 9 : 29 : interval,
    formatter: (_: string, i: number) => {
      const day = data[i];
      return day ? narrow ? formatStudyDate(day.date, { month: "numeric", day: "numeric" }) : day.label : "";
    },
  });
  const option: EChartsOption = {
    grid: { left: 10, right: 26, top: 16, bottom: 8, containLabel: true },
    tooltip: {
      ...learnerChartTooltip, trigger: "axis", axisPointer: { type: "line" },
      formatter: (params) => {
        const day = data[(Array.isArray(params) ? params[0] : params)?.dataIndex];
        return day ? [formatStudyDate(day.date), "Answer attempts   " + day.cards, "Completed sessions   " + day.sessions].join("\n") : "";
      },
    },
    xAxis: {
      type: "category", boundaryGap: false, data: data.map(({ date }) => date),
      axisLine: { lineStyle: { color: colors.grid } }, axisTick: { show: false },
      axisLabel: { color: colors.muted, fontSize: 11, hideOverlap: true, showMaxLabel: true, ...axisLabels(false) },
    },
    yAxis: { type: "value", min: 0, minInterval: 1, max: ({ max }) => Math.max(1, Math.ceil(max)), splitLine: { lineStyle: { color: colors.grid } }, axisLabel: { color: colors.muted, fontSize: 11 } },
    series: [
      { name: "Answer attempts", type: "line", smooth: false, data: data.map(({ cards }) => cards), symbol: "circle", showSymbol: range === 7, symbolSize: 6, lineStyle: { color: colors.primary, width: 3, type: "solid" }, itemStyle: { color: colors.primary }, areaStyle: { color: colors.remaining, opacity: 0.8 } },
      { name: "Completed sessions", type: "line", smooth: false, data: data.map(({ sessions }) => sessions), symbol: "circle", showSymbol: range === 7, symbolSize: 5, lineStyle: { color: colors.emphasized, width: 2.5, type: "dashed" }, itemStyle: { color: colors.emphasized }, areaStyle: { color: colors.secondary, opacity: 0.35 } },
    ],
    media: [
      { query: { maxWidth: 420 }, option: { xAxis: { axisLabel: axisLabels(true) } } },
      { option: { xAxis: { axisLabel: axisLabels(false) } } },
    ],
  };
  return { data, totals, option };
}

export function groupQuestionResults<T extends string>(
  types: readonly T[],
  attempts: readonly { question: { type: T }; result: { correct: boolean } }[],
) {
  return types.flatMap((type) => {
    const group = attempts.filter(({ question }) => question.type === type);
    return group.length ? [{ type, count: group.length, correct: group.filter(({ result }) => result.correct).length }] : [];
  });
}

export function buildCompletionPerformance(rows: readonly { label: string; count: number; correct: number }[]): EChartsOption {
  const categories = rows.filter(({ count }) => count > 0).map((row) => ({
    ...row, incorrect: row.count - row.correct, accuracy: row.correct / row.count * 100,
  }));
  const series = (correct: boolean): BarSeriesOption => ({
    name: correct ? "Correct" : "Incorrect",
    type: "bar",
    stack: "attempts",
    barWidth: 22,
    data: categories.map(({ accuracy }) => ({
      value: correct ? accuracy : 100 - accuracy,
      itemStyle: {
        color: correct ? colors.primary : colors.secondary,
        borderRadius: accuracy === 0 || accuracy === 100 ? 6 : correct ? [6, 0, 0, 6] : [0, 6, 6, 0],
      },
    })),
  });
  return {
    tooltip: {
      ...learnerChartTooltip, trigger: "axis", axisPointer: { type: "shadow" },
      formatter: (params) => {
        const row = categories[(Array.isArray(params) ? params[0] : params)?.dataIndex];
        return row ? [row.label, Math.round(row.accuracy) + "% accuracy", "Correct   " + row.correct, "Incorrect   " + row.incorrect].join("\n") : "";
      },
    },
    grid: { left: 0, right: 30, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: "value", min: 0, max: 100, interval: 25, axisLabel: { color: colors.muted, fontSize: 11, hideOverlap: true, formatter: "{value}%" }, splitLine: { lineStyle: { color: colors.grid } } },
    yAxis: {
      type: "category", inverse: true, data: categories.map(({ label }) => label),
      axisLabel: { color: colors.foreground, width: 100, overflow: "break", fontSize: 11, lineHeight: 14, formatter: (label, i) => label + "\n" + Math.round(categories[i].accuracy) + "% accuracy" },
      axisLine: { show: false }, axisTick: { show: false },
    },
    series: [series(true), series(false)],
  };
}
