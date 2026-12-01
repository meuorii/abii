import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { SubjectFolder } from "@/models/SubjectFolder";
import { Folder } from "@/models/Folder";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { notFound, redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { TopicDetailClient } from "@/components/subjects/topic-detail-client";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Flashcard } from "@/models/Flashcard";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { getSubjectMastery } from "@/lib/quiz/service";
import { emptyTypeProgress } from "@/lib/quiz/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ subjectId: string; topicId: string }> };

export default async function TopicPage({ params }: Props) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId, topicId } = await params;
  if (!isValidObjectId(subjectId) || !isValidObjectId(topicId)) notFound();
  await connectToDatabase();
  const subject = await Subject.findOne({ _id: subjectId, userId: user._id }).select("_id name subjectFolderId").lean();
  if (!subject) notFound();
  const [topic, topicDocs, mastery] = await Promise.all([
    Topic.findOne({ _id: topicId, subjectId: subject._id, userId: user._id }).select("_id subjectId folderId name description position createdAt updatedAt").lean(),
    Topic.find({ userId: user._id, subjectId: subject._id }).select("_id name").sort({ position: 1, _id: 1 }).lean(),
    getSubjectMastery(user._id),
  ]);
  if (!topic) notFound();
  const [subjectFolder, topicFolder] = await Promise.all([
    subject.subjectFolderId ? SubjectFolder.findOne({ _id: subject.subjectFolderId, userId: user._id }).select("_id name").lean() : null,
    topic.folderId ? Folder.findOne({ _id: topic.folderId, subjectId: subject._id, userId: user._id }).select("_id name").lean() : null,
  ]);
  const cards = await Flashcard.find({ userId: user._id, subjectId: subject._id, topicId: topic._id })
    .select("_id flashcardType question answer hint createdAt").sort({ createdAt: -1 }).lean();
  const reviewed = mastery.reviewedCardIds;
  const topicMastery = mastery.byTopic.get(String(topic._id)) ?? { total: cards.length, usable: 0, reviewed: 0, mastered: 0, completedRequirements: 0, totalRequirements: 0, due: cards.length, correct: 0, incorrect: 0, progress: 0 };
  const topicTypeMastery = mastery.byTypeByTopic.get(String(topic._id)) ?? emptyTypeProgress();
  return (
    <div className="min-w-0 space-y-5 p-4 pb-24 sm:p-6 xl:p-7">
      <LearnerNavigation items={[{ label: "My Subjects", href: "/subjects" }, ...(subjectFolder ? [{ label: subjectFolder.name, href: `/subjects/folders/${subjectFolder._id}` }] : []), { label: subject.name, href: `/subjects/${subject._id}` }, ...(topicFolder ? [{ label: topicFolder.name, href: `/subjects/${subject._id}/folders/${topicFolder._id}` }] : []), { label: topic.name }]} back={topicFolder ? { label: topicFolder.name, href: `/subjects/${subject._id}/folders/${topicFolder._id}` } : { label: subject.name, href: `/subjects/${subject._id}` }} />
      <AbiiPageHero
        variant="topic-detail"
        headingId="topic-hero-title"
        eyebrow={<p>Your learning materials</p>}
        title={<h1 className="abii-hero-heading">Learn a little, <span className="abii-hero-emphasis">remember more.</span></h1>}
        description={<p className="max-w-xl break-words">Practice {topic.name} in {subject.name}.</p>}
        mascotSrc="/dashboard-hero/my-subjects.png"
        mascotAlt=""
        priority
      />
      <TopicDetailClient subjectId={String(subject._id)} subjectName={subject.name} topic={{ id: String(topic._id), name: topic.name, count: cards.length }} mastery={topicMastery} typeMastery={topicTypeMastery} topicOptions={topicDocs.map((item) => ({ id: String(item._id), name: item.name }))} initialCards={cards.map((card) => ({ id: String(card._id), topicId: String(topic._id), topicName: topic.name, flashcardType: card.flashcardType === "items" ? "items" as const : "standard" as const, question: card.question, answer: card.answer, hint: card.hint ?? "", reviewed: reviewed.has(String(card._id)) }))}/>
    </div>
  );
}
