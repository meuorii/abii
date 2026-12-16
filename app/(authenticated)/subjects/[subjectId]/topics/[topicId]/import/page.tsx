import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import type { ImportPageProps } from "@/components/subjects/import/workspace-page";
export const dynamic = "force-dynamic";
export default async function ImportPage({ params }: ImportPageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId, topicId } = await params;
  if (![subjectId, topicId].every(id => /^[a-f\d]{24}$/i.test(id))) notFound();
  await connectToDatabase();
  const [subject, topic] = await Promise.all([
    Subject.exists({ _id: subjectId, userId: user._id }),
    Topic.exists({ _id: topicId, subjectId, userId: user._id }),
  ]);
  if (!subject || !topic) notFound();
  redirect(`/subjects/${subjectId}/topics/${topicId}/paste`);
}
