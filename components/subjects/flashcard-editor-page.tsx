
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { subjectWorkspaceNavigation, workspaceCard } from "@/lib/subjects/workspace-data";
import { flashcardCollectionHref } from "@/lib/subjects/workspace";
import { Subject } from "@/models/Subject";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Topic } from "@/models/Topic";
import { Flashcard } from "@/models/Flashcard";
import { FlashcardEditor } from "./flashcard-editor";
import { WorkspaceSkeleton } from "./workspace-skeleton";

export async function FlashcardEditorPage({ params, searchParams }: {
  params: Promise<{ subjectId: string; flashcardId?: string }>;
  searchParams: Promise<{ topicId?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [{ subjectId, flashcardId }, { topicId }] = await Promise.all([params, searchParams]);
  if (!isValidObjectId(subjectId) || (flashcardId && !isValidObjectId(flashcardId)) ||
    (topicId !== undefined && (typeof topicId !== "string" || !isValidObjectId(topicId)))) notFound();
  await connectToDatabase();
  const subject = await Subject.findOne({ _id: subjectId, userId: user._id }).select("_id name subjectFolderId").lean();
  if (!subject) notFound();
  const scope = { userId: user._id, subjectId: subject._id };
  const [topics, card, folder] = await Promise.all([
    Topic.find(scope).select("_id name").sort({ position: 1, _id: 1 }).lean(),
    flashcardId ? Flashcard.findOne({ ...scope, _id: flashcardId }).select("_id topicId flashcardType question answer hint explanation explanationMode choiceMode customDistractors supportedReviewTypes").lean() : null,
    subject.subjectFolderId ? SubjectFolder.findOne({ _id: subject.subjectFolderId, userId: user._id }).select("_id name").lean() : null,
  ]);
  const options = topics.map(topic => ({ id: String(topic._id), name: topic.name }));
  const lockedTopic = typeof topicId === "string" ? options.find(topic => topic.id === topicId.toLowerCase()) : undefined;
  if ((flashcardId && !card) || (topicId !== undefined && !lockedTopic) ||
    (card && lockedTopic && String(card.topicId) !== lockedTopic.id)) notFound();

  const id = String(subject._id);
  const destination = flashcardCollectionHref(id, lockedTopic?.id);
  const { ancestors, current } = subjectWorkspaceNavigation(subject, folder);
  const names = new Map(options.map(topic => [topic.id, topic.name]));
  return <FlashcardEditor key={`${flashcardId ?? "new"}:${lockedTopic?.id ?? "subject"}`} subjectId={id} subjectName={subject.name}
    initial={card ? workspaceCard(card, names) : undefined}
    topicOptions={lockedTopic ? [lockedTopic] : options} lockedTopic={lockedTopic} destination={destination}
    ancestry={lockedTopic ? [...ancestors, current] : ancestors}
    skeleton={<WorkspaceSkeleton kind="editor" crumbs={ancestors.length + (lockedTopic ? 3 : 2)} enumeration={card?.flashcardType === "items"} customChoices={card?.choiceMode === "custom"} />} />;
}
