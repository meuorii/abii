
"use client";

import Link from "next/link";
import { Button, buttonClassNames } from "@/components/ui/button";
import type { FlashcardItem, FolderOption, SubjectItem } from "@/lib/subjects/workspace";
import { SubjectActions } from "./subject-actions";
import { FlashcardPanel, useFlashcardControls } from "./topic-detail-client";
import { TopicsSection, type TopicItem } from "./topics-section";
import { CollectionPanel, useWorkspaceState, WorkspaceTabs } from "./workspace-controls";

const tabs = [{ id: "topics", label: "Topics" }, { id: "flashcards", label: "All Flashcards" }] as const;
type SubjectTab = typeof tabs[number]["id"];

export function SubjectDetailClient({ subject, folders, topics, cards, parentHref, initialTab }: {
  subject: Pick<SubjectItem, "id" | "name" | "subjectFolderId">;
  folders: FolderOption[];
  topics: TopicItem[];
  cards: FlashcardItem[];
  parentHref: string;
  initialTab?: SubjectTab;
}) {
  const [{ tab }, update] = useWorkspaceState<{ tab: SubjectTab }>(`subject-tab:${subject.id}`, { tab: initialTab ?? "topics" }, initialTab ? { tab: initialTab } : undefined);
  const active = tab === "flashcards" ? "flashcards" : "topics";
  const controls = useFlashcardControls({ subjectId: subject.id, topics, cards });
  return <>
    <WorkspaceTabs tabs={tabs} active={active} onChange={next => update({ tab: next })} actions={<>
      {cards.length ? <Link href={`/review/setup?subjectId=${subject.id}`} className={buttonClassNames({ variant: "outline" })}>Study Subject</Link> :
        <Button variant="outline" disabled>Study Subject</Button>}
      <SubjectActions subject={subject} folders={folders} afterDelete={parentHref}
        deleteFlashcards={active === "flashcards" ? controls.deleteFlashcards : undefined} />
    </>}/>
    <CollectionPanel id="topics" active={active === "topics"}><TopicsSection subjectId={subject.id} topics={topics} /></CollectionPanel>
    <CollectionPanel id="flashcards" active={active === "flashcards"}><FlashcardPanel controls={controls} /></CollectionPanel>
  </>;
}
