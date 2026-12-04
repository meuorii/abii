import { addCalendarDays } from "../badges/study-day";

export type StudyCalendarData = {
  month: string;
  start: string;
  end: string;
  today: string;
  timezone: string;
  earliestMonth: string;
  counts: Record<string, number>;
};

export function shiftStudyMonth(month: string, offset: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + offset, 1)).toISOString().slice(0, 7);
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
