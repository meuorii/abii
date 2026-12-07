import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";

export function SubjectDetailSkeleton() {
  return <WorkspaceSkeleton kind="topics" tabs="subject" crumbs={2} />;
}

export function SubjectFolderDetailSkeleton() {
  return <WorkspaceSkeleton kind="subjects" crumbs={2} />;
}

export function TopicDetailSkeleton() {
  return <WorkspaceSkeleton kind="flashcards" crumbs={3} />;
}
