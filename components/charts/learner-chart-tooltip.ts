import { learnerChartColors } from "./learner-chart-colors";

export const learnerChartTooltip = {
  renderMode: "richText",
  confine: true,
  backgroundColor: "#FFF9FC",
  borderColor: learnerChartColors.grid,
  borderWidth: 1,
  borderRadius: 12,
  padding: 16,
  textStyle: { color: learnerChartColors.foreground, fontSize: 12, lineHeight: 20 },
} as const;
