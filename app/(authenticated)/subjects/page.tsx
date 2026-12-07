
import { redirect } from "next/navigation";
import { StudyLibrary } from "@/components/subjects/study-library";
import { WorkspaceFrame } from "@/components/subjects/workspace-frame";
import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { listWorkspaceSubjects, workspaceFolders } from "@/lib/subjects/workspace-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SubjectsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await connectToDatabase();
  const [{ tab }, subjects, folderDocs] = await Promise.all([searchParams, listWorkspaceSubjects(user._id), workspaceFolders(user._id)]);
  const counts = new Map<string, number>();
  for (const { subjectFolderId } of subjects) {
    if (subjectFolderId) counts.set(subjectFolderId, (counts.get(subjectFolderId) ?? 0) + 1);
  }
  const folders = folderDocs.map(folder => {
    const id = String(folder._id);
    return { id, name: folder.name, description: folder.description ?? "", updatedAt: folder.updatedAt.toISOString(), subjectCount: counts.get(id) ?? 0 };
  });
  const initialTab = tab === "folders" || tab === "subjects" ? tab : undefined;
  const layout = initialTab ?? (folders.length ? "folders" : "subjects");
  return <WorkspaceFrame eyebrow="Your study library" lead="Your subjects, your " accent="progress."
    description="Organize your subjects and topics in one place."
    skeleton={<WorkspaceSkeleton kind={layout} tabs="library" count={layout === "folders" ? folders.length : subjects.length} />}>
    <StudyLibrary subjects={subjects} folders={folders} initialTab={initialTab} ownerScope={String(user._id)} />
  </WorkspaceFrame>;
}
