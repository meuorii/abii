import { NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { activeOrdinaryAccount, User } from "@/models/User";
import { Subject } from "@/models/Subject";
import { Flashcard } from "@/models/Flashcard";
import { ReviewRecord } from "@/models/ReviewRecord";
import { QuizSession } from "@/models/QuizSession";
import { Topic } from "@/models/Topic";
import { Folder } from "@/models/Folder";
import { SubjectFolder } from "@/models/SubjectFolder";
import { TransactionUnavailableError, withRequiredTransaction } from "@/lib/mongodb-transaction";
import { UserBadge } from "@/models/UserBadge";
import { AchievementEvent } from "@/models/AchievementEvent";
import { BadgeReconciliation } from "@/models/BadgeReconciliation";
import { AnnouncementReceipt } from "@/models/Announcement";
import { Notification } from "@/models/Notification";
import { MobileSession } from "@/models/MobileSession";
export const runtime = "nodejs";
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in before deleting your account." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Please confirm account deletion." }, { status: 400 }); }
  if (body.confirmation !== "DELETE") return NextResponse.json({ error: "Type DELETE to confirm account deletion." }, { status: 400 });
  await connectToDatabase();
  try {
    await withRequiredTransaction(async (session) => {
      const removed = await User.deleteOne({ _id: user._id, ...activeOrdinaryAccount }, { session });
      if (!removed.deletedCount) throw new Error("Account unavailable for deletion");
      await UserBadge.deleteMany({ userId: user._id }, { session });
      await AchievementEvent.deleteMany({ userId: user._id }, { session });
      await BadgeReconciliation.deleteMany({ userId: user._id }, { session });
      await Notification.deleteMany({ userId: user._id }, { session });
      await AnnouncementReceipt.deleteMany({ userId: user._id }, { session });
      await ReviewRecord.deleteMany({ userId: user._id }, { session });
      await QuizSession.deleteMany({ userId: user._id }, { session });
      await Flashcard.deleteMany({ userId: user._id }, { session });
      await Topic.deleteMany({ userId: user._id }, { session });
      await Folder.deleteMany({ userId: user._id }, { session });
      await SubjectFolder.deleteMany({ userId: user._id }, { session });
      await Subject.deleteMany({ userId: user._id }, { session });
      await MobileSession.deleteMany({ userId: user._id }, { session });
    });
  } catch (error) {
    console.error("Account data could not be deleted.", error);
    if (error instanceof TransactionUnavailableError) return NextResponse.json({ error: error.message }, { status: 503 });
    return NextResponse.json({ error: "Your account could not be deleted. No changes were saved." }, { status: 500 });
  }
  if (request.headers.has("authorization")) return NextResponse.json({ message: "Account deleted." });
  await destroySession();
  return NextResponse.json({ message: "Account deleted.", redirectTo: "/" });
}
