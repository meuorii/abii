import "server-only";
import type { Types } from "mongoose";
import { ReviewRecord } from "@/models/ReviewRecord";
import type { LatestReviewSchedule } from "./schedule";

export async function loadLatestReviewSchedules(userId: Types.ObjectId | string, cardIds: Types.ObjectId[]) {
  if (!cardIds.length) return new Map<string, LatestReviewSchedule>();
  const latest = await ReviewRecord.aggregate<LatestReviewSchedule & { _id: Types.ObjectId }>([
    { $match: { userId, flashcardId: { $in: cardIds } } },
    { $sort: { reviewedAt: -1, _id: -1 } },
    { $group: { _id: "$flashcardId", nextReviewAt: { $first: "$nextReviewAt" }, result: { $first: "$result" } } },
  ]);
  return new Map(latest.map((record) => [String(record._id), record]));
}
