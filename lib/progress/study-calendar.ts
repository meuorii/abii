import { addCalendarDays, currentConsecutiveDayStreak, longestConsecutiveDayStreak, studyDayKey } from "../badges/study-day";

export type StudyCalendarMetrics = { studyDays: number; longestStreak: number; currentStreak: number };

export type StudyCalendarData = {
  month: string;
  start: string;
  end: string;
  today: string;
  timezone: string;
  earliestMonth: string;
  counts: Record<string, number>;
  metrics: StudyCalendarMetrics;
};

export type StudyCalendarInitialResult =
  | { status: "success"; data: StudyCalendarData }
  | { status: "error" };

const STUDY_CALENDAR_HISTORY_MONTHS = 12;
const STUDY_CALENDAR_VISIBLE_MONTHS = 6;
export const STUDY_CELL_GAP = 3;
const MIN_STUDY_CELL_SIZE = 14;
export const STUDY_CALENDAR_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function isStudyCalendarMonth(month: string) {
  return /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month);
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

export function studyCalendarCellRect(
  { week, weekday }: { week: number; weekday: number },
  { cellSize, pitch }: { cellSize: number; pitch: number },
) {
  return { left: week * pitch, top: weekday * pitch, width: cellSize, height: cellSize };
}

function calendarStart(month: string, earliest: string, months: number) {
  const preceding = shiftStudyMonth(month, 1 - months);
  return (preceding < earliest ? earliest : preceding) + "-01";
}

/** Date-shaped placeholders before the account's study timezone and history have loaded. */
export function studyCalendarPlaceholderRange(today: string) {
  const month = today.slice(0, 7);
  return { month, start: shiftStudyMonth(month, 1 - STUDY_CALENDAR_VISIBLE_MONTHS) + "-01", end: addCalendarDays(today, 1) };
}

/** The inclusive start and exclusive end of the bounded server payload. */
export function studyCalendarRange(month: string, earliest: string, today: string) {
  if (!isStudyCalendarMonth(month) || month < earliest || month > today.slice(0, 7)) {
    throw new RangeError("Invalid study calendar month");
  }
  const start = calendarStart(month, earliest, STUDY_CALENDAR_HISTORY_MONTHS);
  const end = month === today.slice(0, 7) ? addCalendarDays(today, 1) : shiftStudyMonth(month, 1) + "-01";
  return { start, end };
}

function sundayOffset(date: string) {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function studyCalendarWeeks(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  return days > 0 ? Math.ceil((days + sundayOffset(start)) / 7) : 0;
}

export function studyCalendarGrid(start: string, end: string) {
  const days = [];
  for (let date = start, i = sundayOffset(start); date < end; date = addCalendarDays(date, 1), i++) {
    days.push({ date, week: Math.floor(i / 7), weekday: i % 7 });
  }
  return { days, weeks: studyCalendarWeeks(start, end) };
}

export function fitStudyCalendar(range: Pick<StudyCalendarData, "month" | "start" | "end">, availableWidth: number) {
  let start = range.month + "-01";
  let weeks = studyCalendarWeeks(start, range.end);
  const capacity = Math.floor((availableWidth + STUDY_CELL_GAP) / (MIN_STUDY_CELL_SIZE + STUDY_CELL_GAP));
  for (let offset = 1; offset < STUDY_CALENDAR_VISIBLE_MONTHS; offset++) {
    const earlier = shiftStudyMonth(range.month, -offset) + "-01";
    if (earlier < range.start) break;
    const required = studyCalendarWeeks(earlier, range.end);
    if (required > capacity) break;
    start = earlier;
    weeks = required;
  }
  const fittedSize = (availableWidth - (weeks - 1) * STUDY_CELL_GAP) / weeks;
  // A partial earliest history can contain only a handful of weeks.
  // Avoid a screen-tall plot in that case while keeping every real date.
  const cellSize = Math.max(1, weeks < 8 ? Math.min(56, fittedSize) : fittedSize);
  const pitch = cellSize + STUDY_CELL_GAP;
  return { start, end: range.end, weeks, cellSize, pitch, width: weeks * pitch - STUDY_CELL_GAP, height: 7 * pitch - STUDY_CELL_GAP };
}

export function isVisibleStudyDate(date: string, range: { start: string; end: string }) {
  return date >= range.start && date < range.end;
}

export function getCoveredStudyCalendarWindow(data: StudyCalendarData | undefined, month: string) {
  if (!data || !isStudyCalendarMonth(month) || month < data.earliestMonth || month > data.today.slice(0, 7)) return undefined;
  const range = studyCalendarRange(month, data.earliestMonth, data.today);
  const visibleStart = calendarStart(month, data.earliestMonth, STUDY_CALENDAR_VISIBLE_MONTHS);
  if (visibleStart < data.start || range.end > data.end) return undefined;
  return { ...data, month, start: range.start < data.start ? data.start : range.start, end: range.end };
}

export function summarizeStudyCalendar(rows: readonly { date: string; count: number }[], range: { start: string; end: string }, today: string) {
  const days = new Set<string>();
  const counts: Record<string, number> = {};
  for (const { date, count } of rows) {
    if (count <= 0 || date > today) continue;
    days.add(date);
    if (isVisibleStudyDate(date, range)) counts[date] = count;
  }
  return { counts, metrics: {
    studyDays: days.size,
    longestStreak: longestConsecutiveDayStreak(days),
    currentStreak: currentConsecutiveDayStreak(days, today),
  } };
}

export const studyHeatColors = ["#FFF9FC", "#FFE8EF", "#FBC9D9", "#F9A2BD", "#F8769C"] as const;

export function studyHeatLevel(count: number) {
  return count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : count === 1 ? 1 : 0;
}
