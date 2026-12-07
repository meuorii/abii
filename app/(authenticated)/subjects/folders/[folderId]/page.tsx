
import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { LearnerNavigation } from "@/components/ui/learner-navigation";
import { SubjectCollection } from "@/components/subjects/study-library";
import { WorkspaceFrame } from "@/components/subjects/workspace-frame";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { listWorkspaceSubjects, workspaceFolders } from "@/lib/subjects/workspace-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SubjectFolderPage({ params }: { params: Promise<{ folderId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { folderId } = await params;
  const unfiled = folderId === "unfiled";
  if (!unfiled && !isValidObjectId(folderId)) notFound();
  await connectToDatabase();
  const folders = await workspaceFolders(user._id);
  const folder = unfiled ? null : folders.find(item => String(item._id) === folderId.toLowerCase());
  if (!unfiled && !folder) notFound();
  const subjects = await listWorkspaceSubjects(user._id, folder?._id ?? null);
  const library = { label: "My Subjects", href: "/subjects" };
  const name = folder?.name ?? "No folder";
  return <WorkspaceFrame eyebrow="Your subject collection" lead="Explore your "
    accent={folder ? name : "unfiled subjects"} suffix={folder ? " subjects." : "."}
    description="Keep your learning materials organized and ready to study."
    navigation={<LearnerNavigation items={[library, { label: name }]} back={library} />}
    skeleton={<WorkspaceSkeleton kind="subjects" crumbs={2} count={subjects.length} />}>
    <SubjectCollection subjects={subjects} folders={folders.map(item => ({ id: String(item._id), name: item.name }))}
      folderId={folder ? String(folder._id) : null} ownerScope={String(user._id)} />
  </WorkspaceFrame>;
}
