
import "server-only";
import type { Types } from "mongoose";
import { Subject } from "@/models/Subject";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Topic } from "@/models/Topic";
import { Flashcard } from "@/models/Flashcard";
import type { FlashcardItem } from "./workspace";

export function workspaceFolders(userId: Types.ObjectId) {
  return SubjectFolder.find({ userId }).select("_id name description updatedAt").lean();
}

export async function listWorkspaceSubjects(userId: Types.ObjectId, folderId?: Types.ObjectId | null) {
  const subjects = await Subject.find({ userId, ...(folderId !== undefined ? { subjectFolderId: folderId } : {}) }).select("_id name subjectFolderId").lean();
  if (!subjects.length) return [];
  const scope = { userId, subjectId: { $in: subjects.map(subject => subject._id) } };
  const pipeline = [{ $match: scope }, { $group: { _id: "$subjectId", count: { $sum: 1 } } }];
  const [topics, cards] = await Promise.all([
    Topic.aggregate<{ _id: Types.ObjectId; count: number }>(pipeline),
    Flashcard.aggregate<{ _id: Types.ObjectId; count: number }>(pipeline),
  ]);
  const topicCounts = new Map(topics.map(row => [String(row._id), row.count]));
  const cardCounts = new Map(cards.map(row => [String(row._id), row.count]));
  return subjects.map(subject => {
    const id = String(subject._id);
    return { id, name: subject.name, subjectFolderId: subject.subjectFolderId ? String(subject.subjectFolderId) : null, topicCount: topicCounts.get(id) ?? 0, flashcardCount: cardCounts.get(id) ?? 0 };
  });
}

export async function listWorkspaceCards(userId: Types.ObjectId, subjectId: Types.ObjectId, topicId?: Types.ObjectId) {
  return Flashcard.find({ userId, subjectId, ...(topicId ? { topicId } : {}) })
    .select("_id topicId flashcardType question answer hint explanation explanationMode choiceMode customDistractors supportedReviewTypes createdAt").sort({ createdAt: -1, _id: -1 }).lean();
}

export function workspaceCard(card: Awaited<ReturnType<typeof listWorkspaceCards>>[number], topicNames: Map<string, string>): FlashcardItem {
  const topicId = card.topicId ? String(card.topicId) : null;
  return { id: String(card._id), topicId, topicName: topicId ? topicNames.get(topicId) ?? null : null, flashcardType: card.flashcardType === "items" ? "items" : "standard", question: card.question, answer: card.answer, hint: card.hint ?? "", explanation: card.explanation ?? "", explanationMode: card.explanationMode ?? undefined, choiceMode: card.choiceMode ?? undefined, customDistractors: card.customDistractors ?? undefined, supportedReviewTypes: card.supportedReviewTypes ?? undefined };
}

export function subjectWorkspaceNavigation(subject: { _id: unknown; name: string }, folder?: { _id: unknown; name: string } | null) {
  const library = { label: "My Subjects", href: "/subjects" };
  const folderCrumb = folder ? { label: folder.name, href: `/subjects/folders/${folder._id}` } : null;
  return { ancestors: folderCrumb ? [library, folderCrumb] : [library], parent: folderCrumb ?? library, current: { label: subject.name, href: `/subjects/${subject._id}?tab=topics` } };
}
