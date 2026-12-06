import type { EChartsOption } from "echarts";
import { addCalendarDays } from "../../lib/badges/study-day";
import { STUDY_CELL_GAP, studyCalendarCellRect, studyCalendarGrid, studyHeatColors, studyHeatLevel, type fitStudyCalendar } from "../../lib/progress/study-calendar";

export function buildStudyCalendarOption(geometry: ReturnType<typeof fitStudyCalendar>, counts: Readonly<Record<string, number>>): EChartsOption {
  const { start, end, pitch } = geometry;
  const { days } = studyCalendarGrid(start, end);
  return {
    calendar: {
      range: [start, addCalendarDays(end, -1)],
      orient: "horizontal",
      cellSize: [pitch, pitch],
      left: -STUDY_CELL_GAP / 2,
      top: -STUDY_CELL_GAP / 2,
      dayLabel: { show: false, firstDay: 0 },
      monthLabel: { show: false },
      yearLabel: { show: false },
      splitLine: { show: false },
      itemStyle: { color: "transparent", borderWidth: 0 },
    },
    series: [{
      type: "custom",
      coordinateSystem: "calendar",
      data: days.map(({ date }) => [date, counts[date] ?? 0]),
      renderItem: ({ dataIndex }, api) => {
        const { left, top, width, height } = studyCalendarCellRect(days[dataIndex], geometry);
        const level = studyHeatLevel(Number(api.value(1)));
        const inset = level === 0 ? 0.5 : 0;
        return {
          type: "rect",
          shape: {
            x: left + inset, y: top + inset,
            width: width - 2 * inset, height: height - 2 * inset, r: 3,
          },
          style: { fill: studyHeatColors[level], ...(level === 0 && { stroke: "#E8DDE1", lineWidth: 1 }) },
          cursor: "pointer",
        };
      },
    }],
  };
}
