import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { SubjectFolder } from "@/models/SubjectFolder";
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { TopicsSection } from "@/components/subjects/topics-section";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Subject } from "@/models/Subject";
import { Folder } from "@/models/Folder";
import { Topic } from "@/models/Topic";
import { Flashcard } from "@/models/Flashcard";
import { BookOpen, CreditCard } from "lucide-react";
import { StudyStatistics } from "@/components/subjects/study-statistics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ subjectId: string; folderId: string }> };

export default async function FolderDetailPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId, folderId } = await params;
  if (!isValidObjectId(subjectId)) notFound();
  await connectToDatabase();
  const subject = await Subject.findOne({ _id: subjectId, userId: user._id }).select("_id name subjectFolderId").lean();
  if (!subject) notFound();
  const subjectFolder = subject.subjectFolderId ? await SubjectFolder.findOne({ _id: subject.subjectFolderId, userId: user._id }).select("_id name").lean() : null;
  const unfiled = folderId === "unfiled";
  if (!unfiled && !isValidObjectId(folderId)) notFound();
  const folder = unfiled ? null : await Folder.findOne({ _id: folderId, subjectId: subject._id, userId: user._id }).select("_id name description").lean();
  if (!unfiled && !folder) notFound();
  const topicFilter = unfiled ? { userId: user._id, subjectId: subject._id, $or: [{ folderId: null }, { folderId: { $exists: false } }] } : { userId: user._id, subjectId: subject._id, folderId: folder!._id };
  const topicIds = await Topic.find(topicFilter).distinct("_id");
  const [topicCount, flashcardCount] = await Promise.all([Topic.countDocuments(topicFilter), Flashcard.countDocuments({ userId: user._id, subjectId: subject._id, topicId: { $in: topicIds } })]);
  const title = folder?.name ?? "Unfiled Topics";
  return <div className="space-y-4 p-4 pb-24 sm:p-5 xl:p-6">
    <LearnerNavigation items={[{ label: "My Subjects", href: "/subjects" }, ...(subjectFolder ? [{ label: subjectFolder.name, href: `/subjects/folders/${subjectFolder._id}` }] : []), { label: subject.name, href: `/subjects/${subject._id}` }, { label: title }]} back={{ label: subject.name, href: `/subjects/${subject._id}` }} />
    <AbiiPageHero
      variant="topic-folder"
      headingId="topic-folder-hero-title"
      eyebrow={<p>Your topic collection</p>}
      title={<h1 className="abii-hero-heading">Keep your topics <span className="abii-hero-emphasis">together.</span></h1>}
      description={<p className="max-w-sm">{unfiled ? "Organize topics that aren’t in a folder yet." : `Explore topics in ${folder!.name} for ${subject.name}.`}</p>}
      mascotSrc="/dashboard-hero/my-subjects.png"
      mascotAlt=""
      priority
    />
    <StudyStatistics label="Topic folder statistics" columns={2} items={[{ label: "Total Topics", value: topicCount, icon: BookOpen }, { label: "Total Flashcards", value: flashcardCount, icon: CreditCard }]} />
    <TopicsSection subjectId={String(subject._id)} subjectName={subject.name} folderId={unfiled ? "unfiled" : String(folder!._id)} />
  </div>;
}
