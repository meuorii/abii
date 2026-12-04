import { addCalendarDays, studyDayKey } from "../badges/study-day";

export type StudyCalendarData = {
  month: string;
  start: string;
  end: string;
  today: string;
  timezone: string;
  earliestMonth: string;
  counts: Record<string, number>;
};

export type StudyCalendarInitialResult =
  | { status: "success"; data: StudyCalendarData }
  | { status: "error" };

export function isInitialCalendarWindowCovered(
  result: StudyCalendarInitialResult,
  requestedMonth?: string,
) {
  if (requestedMonth === undefined) return true;
  return result.status === "success" && requestedMonth === result.data.month;
}

export function shiftStudyMonth(month: string, offset: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + offset, 1)).toISOString().slice(0, 7);
}

export function studyCalendarNavigationBounds(createdAt: Date, today: string, timezone: string) {
  const createdYear = studyDayKey(createdAt, timezone).slice(0, 4);
  const latestMonth = today.slice(0, 7);
  return { earliestMonth: [createdYear + "-01", latestMonth].sort()[0], latestMonth };
}

export function calculateStudyCalendarPopoverPlacement(
  anchor: Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width" | "height">,
  viewport: { width: number; height: number; top?: number },
  popover: { width: number; height: number },
) {
  const edge = 8;
  const gap = 14;
  const minTop = viewport.top ?? edge;
  const width = Math.min(popover.width, viewport.width - edge * 2);
  const left = Math.max(edge, Math.min(anchor.left + anchor.width / 2 - width / 2, viewport.width - width - edge));
  const aboveTop = anchor.top - gap - popover.height;
  const placement = aboveTop >= minTop ? "above" : "below";
  const wantedTop = placement === "above" ? aboveTop : anchor.bottom + gap;
  const top = Math.max(minTop, Math.min(wantedTop, viewport.height - popover.height - edge));
  const pointerLeft = Math.max(8, Math.min(anchor.left + anchor.width / 2 - left, width - 8));
  return { left, top, width, pointerLeft, placement } as const;
}

export function studyCalendarCellBounds(center: [number, number], chartWidth: number, chartHeight: number, weeks: number) {
  const pitch = Math.min(chartWidth / weeks, chartHeight / 7);
  return { left: center[0] - pitch / 2, top: center[1] - pitch / 2, width: pitch, height: pitch };
}

export function studyCalendarRange(month: string, earliest: string, latest: string) {
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month) || month < earliest || month > latest) {
    throw new RangeError("Invalid study calendar month");
  }
  return { start: shiftStudyMonth(month, -2) + "-01", end: shiftStudyMonth(month, 1) + "-01" };
}

export function studyCalendarGrid(start: string, end: string) {
  const startOffset = (new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7;
  const days = [];
  for (let date = start, i = startOffset; date < end; date = addCalendarDays(date, 1), i++) {
    days.push({ date, week: Math.floor(i / 7), weekday: i % 7 });
  }
  return { days, weeks: (days.at(-1)?.week ?? 0) + 1 };
}

export const studyHeatColors = ["#FFF9FC", "#FFE8EF", "#FBC9D9", "#F9A2BD", "#F8769C"] as const;

export function studyHeatLevel(count: number) {
  return count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : count === 1 ? 1 : 0;
}
