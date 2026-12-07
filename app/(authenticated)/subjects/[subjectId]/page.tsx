
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { SubjectDetailClient } from "@/components/subjects/subject-detail-client";
import { WorkspaceFrame } from "@/components/subjects/workspace-frame";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { listTopics } from "@/lib/topics/service";
import { listWorkspaceCards, subjectWorkspaceNavigation, workspaceCard, workspaceFolders } from "@/lib/subjects/workspace-data";
import { Subject } from "@/models/Subject";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SubjectDetailPage({ params, searchParams }: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [{ subjectId }, { tab }] = await Promise.all([params, searchParams]);
  if (!isValidObjectId(subjectId)) notFound();
  await connectToDatabase();
  const subject = await Subject.findOne({ _id: subjectId, userId: user._id }).select("_id name subjectFolderId").lean();
  if (!subject) notFound();
  const id = String(subject._id);
  const [topics, cards, folders] = await Promise.all([
    listTopics(String(user._id), id),
    listWorkspaceCards(user._id, subject._id),
    workspaceFolders(user._id),
  ]);
  const folder = folders.find(item => String(item._id) === String(subject.subjectFolderId));
  const { ancestors, parent } = subjectWorkspaceNavigation(subject, folder);
  const topicNames = new Map(topics.map(topic => [topic.id, topic.name]));
  const initialTab = tab === "flashcards" || tab === "topics" ? tab : undefined;
  return <WorkspaceFrame eyebrow="Your subject workspace" lead="Build your knowledge in " accent={subject.name} suffix="."
    description="Explore your topics and manage your flashcards in one place."
    navigation={<LearnerNavigation items={[...ancestors, { label: subject.name }]} back={parent} />}
    skeleton={<WorkspaceSkeleton kind={initialTab === "flashcards" ? "flashcards" : "topics"} tabs="subject"
      crumbs={ancestors.length + 1} count={initialTab === "flashcards" ? cards.length : topics.length} />}>
    <SubjectDetailClient subject={{ id, name: subject.name, subjectFolderId: folder ? String(folder._id) : null }}
      folders={folders.map(item => ({ id: String(item._id), name: item.name }))} topics={topics}
      cards={cards.map(card => workspaceCard(card, topicNames))} parentHref={parent.href} initialTab={initialTab} />
  </WorkspaceFrame>;
}
