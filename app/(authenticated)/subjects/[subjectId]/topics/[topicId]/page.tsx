
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { FlashcardCollection } from "@/components/subjects/topic-detail-client";
import { WorkspaceFrame } from "@/components/subjects/workspace-frame";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { listWorkspaceCards, subjectWorkspaceNavigation, workspaceCard } from "@/lib/subjects/workspace-data";
import { Subject } from "@/models/Subject";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Topic } from "@/models/Topic";
import { importAvailability } from "@/lib/smart-import/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TopicPage({ params }: { params: Promise<{ subjectId: string; topicId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId, topicId } = await params;
  if (!isValidObjectId(subjectId) || !isValidObjectId(topicId)) notFound();
  await connectToDatabase();
  const [subject, topic] = await Promise.all([
    Subject.findOne({ _id: subjectId, userId: user._id }).select("_id name subjectFolderId").lean(),
    Topic.findOne({ _id: topicId, subjectId, userId: user._id }).select("_id name").lean(),
  ]);
  if (!subject || !topic) notFound();
  const [cards, folder, availability] = await Promise.all([
    listWorkspaceCards(user._id, subject._id, topic._id),
    subject.subjectFolderId ? SubjectFolder.findOne({ _id: subject.subjectFolderId, userId: user._id }).select("_id name").lean() : null,
    importAvailability(),
  ]);
  const { ancestors, current } = subjectWorkspaceNavigation(subject, folder);
  const id = String(topic._id);
  const names = new Map([[id, topic.name]]);
  return <WorkspaceFrame eyebrow="Your topic workspace" lead="Strengthen your understanding of " accent={topic.name} suffix="."
    description="Build your flashcards and prepare for your next review."
    navigation={<LearnerNavigation items={[...ancestors, current, { label: topic.name }]} back={current} />}
    skeleton={<WorkspaceSkeleton kind="flashcards" crumbs={ancestors.length + 2} count={cards.length} />}>
    <FlashcardCollection subjectId={String(subject._id)} topicId={id} importAvailable={availability.available} topics={[{ id, name: topic.name }]} cards={cards.map(card => workspaceCard(card, names))} />
  </WorkspaceFrame>;
}
