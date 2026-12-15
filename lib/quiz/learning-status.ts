import { MASTERY_STREAK } from "./config";
import { classifyReviewSchedule, type LatestReviewSchedule } from "./schedule";
import type { LearningStatus } from "./types";

export function learningStatus(
  id: string, schedules: Map<string, LatestReviewSchedule> | undefined,
  streaks: Map<string, number> | undefined, now: Date, retry?: { incorrectLastRound: boolean },
): LearningStatus | undefined {
  if (retry?.incorrectLastRound) return "practice";
  if (!schedules) return;
  const record = schedules.get(id);
  if (!record) return retry ? undefined : "new";
  if (record.result !== "correct" && record.result !== "wrong") return;
  const category = classifyReviewSchedule(record, now);
  if (category === "scheduled" || category === "practice") return category;
  if (category === "later" && streaks) return (streaks.get(id) ?? 0) >= MASTERY_STREAK ? "mastered" : "learning";
}
