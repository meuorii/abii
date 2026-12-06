import "server-only";
import type { Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { loadLatestReviewSchedules } from "@/lib/quiz/review-schedules";
import { Flashcard } from "@/models/Flashcard";
import { summarizeDashboardReviews } from "./review-presentation";

export async function loadDashboardReview(userId: Types.ObjectId, now = new Date()) {
  await connectToDatabase();
  const cards = await Flashcard.find({ userId }).select("_id").lean();
  const latest = await loadLatestReviewSchedules(userId, cards.map(({ _id }) => _id));
  return summarizeDashboardReviews(cards.map(({ _id }) => latest.get(String(_id))), now);
}
