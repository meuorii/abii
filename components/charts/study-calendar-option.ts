import type { EChartsOption } from "echarts";
import { addCalendarDays } from "../../lib/badges/study-day";
import { studyCalendarGrid, studyHeatColors, type StudyCalendarData } from "../../lib/progress/study-calendar";

export function buildStudyCalendarOption(data: StudyCalendarData): EChartsOption {
  const { days } = studyCalendarGrid(data.start, data.end);
  return {
    calendar: {
      range: [data.start, addCalendarDays(data.end, -1)],
      orient: "horizontal",
      cellSize: ["auto", "auto"],
      left: 0, right: 0, top: 0, bottom: 0,
      dayLabel: { show: false, firstDay: 1 },
      monthLabel: { show: false },
      yearLabel: { show: false },
      splitLine: { show: false },
      itemStyle: { color: "transparent", borderWidth: 0 },
    },
    visualMap: {
      type: "piecewise",
      show: false,
      dimension: 1,
      seriesIndex: 0,
      pieces: [
        { value: 0, color: studyHeatColors[0] },
        { value: 1, color: studyHeatColors[1] },
        { value: 2, color: studyHeatColors[2] },
        { gte: 3, lte: 4, color: studyHeatColors[3] },
        { gte: 5, color: studyHeatColors[4] },
      ],
    },
    series: [{
      type: "heatmap",
      coordinateSystem: "calendar",
      label: { show: false },
      data: days.filter(({ date: day }) => day <= data.today).map(({ date: day }) => {
        return {
          value: [day, data.counts[day] ?? 0],
          itemStyle: {
            borderColor: "#FFFFFF",
            borderWidth: 3,
            borderRadius: 3,
          },
          emphasis: { itemStyle: { borderColor: "#FBC9D9", borderWidth: 3 } },
        };
      }),
    }],
  };
}
