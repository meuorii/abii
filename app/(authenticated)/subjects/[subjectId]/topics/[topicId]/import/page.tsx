import { ImportWorkspacePage, type ImportPageProps } from "@/components/subjects/import/workspace-page";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function ImportPage({ params }: ImportPageProps) {
  return <ImportWorkspacePage params={params} />;
}
