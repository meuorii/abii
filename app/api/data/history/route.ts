import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { ReviewRecord } from "@/models/ReviewRecord";
import { QuizSession } from "@/models/QuizSession";
import { clearAchievementActivity } from "@/lib/badges/persistence";
import { User } from "@/models/User";
export const runtime = "nodejs";
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to clear study history." }, { status: 401 });
  await connectToDatabase();
  // Establish the erasure boundary before deleting. Delayed completion writes with
  // an earlier timestamp remain excluded from learner history and exports.
  const erasedAt = new Date(Date.now() + 1);
  await User.updateOne({ _id: user._id }, { $max: { studyHistoryClearedAt: erasedAt } });
  await Promise.all([
    ReviewRecord.deleteMany({ userId: user._id }),
    QuizSession.deleteMany({ userId: user._id, status: "completed" }),
    clearAchievementActivity(String(user._id)),
  ]);
  return NextResponse.json({ message: "Study history cleared." });
}
