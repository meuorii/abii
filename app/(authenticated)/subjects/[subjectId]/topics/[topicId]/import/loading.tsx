import { WorkspaceSkeleton } from "@/components/subjects/workspace-skeleton";

export default function Loading() {
  return <WorkspaceSkeleton kind="import" crumbs={4} />;
}
