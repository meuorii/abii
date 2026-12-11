import type { PieSeriesOption } from "echarts/charts";
import { learnerChartColors } from "../charts/learner-chart-colors";
import type { BadgePageItem } from "./types";

export function badgeCollectionCounts(badges: readonly Pick<BadgePageItem, "unlocked">[]) {
  const total = badges.length;
  const earned = badges.filter((badge) => badge.unlocked).length;
  return { earned, total, remaining: total - earned, percent: total ? Math.round(earned / total * 100) : null };
}

export function buildBadgeCollectionRing(earned: number, total: number, diameter = 0) {
  const thickness = diameter >= 144 ? 12 : diameter >= 120 ? 10 : 8;
  const ring = {
    type: "pie", startAngle: 90, clockwise: true, silent: true, stillShowZeroSum: false,
    radius: [diameter ? Math.max(0, diameter / 2 - thickness) : "83.333%", "100%"],
    label: { show: false },
  } satisfies PieSeriesOption;
  return { series: [
    { ...ring, data: [{ value: 1, itemStyle: { color: learnerChartColors.remaining, borderRadius: 0 } }] },
    ...(earned > 0 ? [{ ...ring, data: [
      { value: earned, itemStyle: { color: learnerChartColors.primary, borderRadius: earned === total ? 0 : thickness / 2 } },
      { value: total - earned, itemStyle: { color: "transparent", borderRadius: 0 } },
    ] }] : []),
  ] };
}
