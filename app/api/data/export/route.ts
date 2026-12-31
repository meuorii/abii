import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Subject } from "@/models/Subject";
import { Flashcard } from "@/models/Flashcard";
import { ReviewRecord } from "@/models/ReviewRecord";
import { QuizSession } from "@/models/QuizSession";
import { Topic } from "@/models/Topic";
import { Folder } from "@/models/Folder";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Notification } from "@/models/Notification";
import { AchievementEvent } from "@/models/AchievementEvent";
export const runtime = "nodejs";
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to export your data." }, { status: 401 });
  await connectToDatabase();
  const account = await User.findById(user._id).select("name email createdAt ageGroup guardianConfirmed termsAcceptedAt termsVersion settings +studyHistoryClearedAt").lean();
  const visibleAfter = account?.studyHistoryClearedAt;
  const [subjects, topics, folders, subjectFolders, flashcards, reviews, sessions, completionEvidence, notifications] = await Promise.all([
    Subject.find({ userId: user._id }).select("name subjectFolderId createdAt updatedAt").lean(),
    Topic.find({ userId: user._id }).select("subjectId folderId name description position createdAt updatedAt").sort({ subjectId: 1, position: 1, _id: 1 }).lean(),
    Folder.find({ userId: user._id }).select("subjectId name description position createdAt updatedAt").sort({ subjectId: 1, position: 1, _id: 1 }).lean(),
    SubjectFolder.find({ userId: user._id }).select("name description position createdAt updatedAt").sort({ position: 1, _id: 1 }).lean(),
    Flashcard.find({ userId: user._id }).select("subjectId topicId flashcardType question answer hint explanation explanationMode choiceMode customDistractors supportedReviewTypes createdAt updatedAt").lean(),
    ReviewRecord.find({ userId: user._id }).select("flashcardId result questionType reviewedAt nextReviewAt createdAt").lean(),
    QuizSession.find({ userId: user._id, status: "completed", ...(visibleAfter ? { createdAt: { $gt: visibleAfter } } : {}) }).select("subjectId subjectName scope topicId topicName type status questions completedAt expiresAt createdAt updatedAt").lean(),
    AchievementEvent.find({ userId: user._id, kind: "quiz-completed", ...(visibleAfter ? { sessionStartedAt: { $gt: visibleAfter } } : {}) }).select("idempotencyKey sessionId sessionStartedAt occurredAt dayKey subjectId subjectName quizType answeredCount correctCount originalQuestionCount firstAttemptCorrectCount scorePercent").sort({ occurredAt: -1, _id: 1 }).lean(),
    Notification.find({ userId: user._id }).select("type title message target metadata readAt createdAt expiresAt").sort({ createdAt: -1, _id: -1 }).lean(),
  ]);
  const payload = { exportedAt: new Date().toISOString(), account, subjectFolders, subjects: subjects.map(subject => ({ ...subject, subjectFolderId: subject.subjectFolderId ?? null })), topics: topics.map(topic => ({ ...topic, folderId: topic.folderId ?? null })), folders, flashcards, reviewHistory: reviews, completedStudySessions: sessions.map(session => ({
    ...session, questions: session.questions.map(question => question.hintRevealed ? question : { ...question, hint: undefined }),
  })), durableCompletedSessionEvidence: completionEvidence, notifications };
  return new Response(JSON.stringify(payload, null, 2), { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="abii-study-data-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "no-store" } });
}
