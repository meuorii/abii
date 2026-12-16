import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { SmartImport } from "@/components/subjects/import/smart-import";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { flashcardCollectionHref } from "@/lib/subjects/workspace";
import { subjectWorkspaceNavigation } from "@/lib/subjects/workspace-data";
import { Subject } from "@/models/Subject";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Topic } from "@/models/Topic";

export type ImportPageProps = { params: Promise<{ subjectId: string; topicId: string }> };

export async function ImportWorkspacePage({ params }: ImportPageProps) {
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
  const [folder] = await Promise.all([
    subject.subjectFolderId ? SubjectFolder.findOne({ _id: subject.subjectFolderId, userId: user._id }).select("_id name").lean() : null,
  ]);
  const { ancestors, current } = subjectWorkspaceNavigation(subject, folder);
  const destination = flashcardCollectionHref(String(subject._id), String(topic._id));
  const parent = { label: topic.name, href: destination };
  return <SmartImport key={destination} destination={destination} topicName={topic.name}
    topicId={String(topic._id)}
    navigation={<LearnerNavigation items={[...ancestors, current, parent, { label: "Paste & Import" }]} back={parent} />}
    skeleton={<WorkspaceSkeleton kind="paste" crumbs={ancestors.length + 3} />} />;
}
