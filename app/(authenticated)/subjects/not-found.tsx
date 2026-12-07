
import Link from "next/link";
import { buttonClassNames } from "@/components/ui/button";
import { workspaceClass } from "@/components/subjects/workspace-layout";

export default function MaterialNotFound() {
  return <div className={workspaceClass}><section className="space-y-3 rounded-2xl border border-border bg-surface p-6">
    <h1 className="text-xl font-bold">Study material unavailable</h1>
    <p className="text-sm text-muted">This subject, topic, or flashcard could not be found.</p>
    <Link href="/subjects" className={buttonClassNames({ variant: "outline" })}>Back to My Subjects</Link>
  </section></div>;
}
