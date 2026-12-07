
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { Folder } from "@/models/Folder";
import { Subject } from "@/models/Subject";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function LegacyTopicFolderPage({ params }: { params: Promise<{ subjectId: string; folderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { subjectId, folderId } = await params;
  if (!isValidObjectId(subjectId) || (folderId !== "unfiled" && !isValidObjectId(folderId))) notFound();
  await connectToDatabase();
  const subject = await Subject.findOne({ _id: subjectId, userId: user._id }).select("_id").lean();
  if (!subject) notFound();
  if (folderId !== "unfiled" && !await Folder.exists({ _id: folderId, subjectId: subject._id, userId: user._id })) notFound();
  redirect(`/subjects/${subject._id}?tab=topics`);
}
