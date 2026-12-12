
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileUp, Plus } from "lucide-react";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { Button, buttonClassNames } from "@/components/ui/button";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { useToast } from "@/components/ui/toast-provider";
import { FLASHCARDS_PAGE_SIZE, flashcardEditorHref, type FlashcardItem, type FolderOption } from "@/lib/subjects/workspace";
import { FlashcardDetailsContent } from "./flashcard-details-content";
import { FlashcardStudioRows } from "./flashcard-studio-rows";
import { TopicForm } from "./topics-section";
import { CollectionEmpty, CollectionSearch, CollectionSelect, toolbarClass, useCollection } from "./workspace-controls";

export function FlashcardCollection({ subjectId, topicId, topics, cards, importAvailable }: { subjectId: string; topicId?: string; topics: FolderOption[]; cards: FlashcardItem[]; importAvailable?: boolean }) {
  const { state, change, clear, toolbar, pagination } = useCollection(`cards:${subjectId}:${topicId ?? "all"}`);
  const [view, setView] = useState<FlashcardItem | null>(null);
  const [remove, setRemove] = useState<FlashcardItem | null>(null);
  const [createTopic, setCreateTopic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();
  const term = state.query.trim().toLowerCase();
  const topicFilter = state.filter === "none" || topics.some(topic => topic.id === state.filter) ? state.filter : "all";
  const shown = cards.filter(card => (
    (!term || `${card.question} ${card.answer} ${card.hint}`.toLowerCase().includes(term)) &&
    (state.type === "all" || state.type === card.flashcardType) &&
    (topicId || topicFilter === "all" || (topicFilter === "none" ? !card.topicName : topicFilter === card.topicId))
  ));

  async function deleteCard() {
    if (!remove || busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${subjectId}/flashcards/${remove.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete this flashcard.");
      toast({ kind: "success", title: "Flashcard deleted" });
      setRemove(null);
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Try again.";
      setError(message);
      toast({ kind: "error", title: "Could not delete flashcard", message });
    } finally { setBusy(false); }
  }

  return <section aria-label="Flashcards" className="space-y-4">
    {topicId && <h2 className="text-xl font-bold text-foreground">Flashcards</h2>}
    <div ref={toolbar} className={toolbarClass}>
      <CollectionSearch label="Search flashcards" value={state.query} onChange={query => change({ query })} />
      {!topicId && <CollectionSelect label="Filter by topic" value={topicFilter} onChange={filter => change({ filter })}>
        <option value="all">All Topics</option>
        {(cards.some(card => !card.topicName) || topicFilter === "none") && <option value="none">Unassigned</option>}
        {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </CollectionSelect>}
      <CollectionSelect label="Filter by flashcard type" value={state.type} onChange={type => change({ type })}>
        <option value="all">All Types</option><option value="standard">Standard</option><option value="items">Enumeration</option>
      </CollectionSelect>
      {topicId && <Link href={`/review/setup?subjectId=${subjectId}&topicId=${topicId}`} className={buttonClassNames({ variant: "outline", className: "whitespace-nowrap" })}>Study Topic</Link>}
      {topicId ? <div className="flex w-full flex-col gap-2 @[34rem]:w-auto @[34rem]:flex-row-reverse @[34rem]:flex-wrap @[34rem]:gap-3">
        <Link href={flashcardEditorHref(subjectId, topicId)} className={buttonClassNames()}>
          <Plus aria-hidden="true" className="size-4" />Create Flashcard</Link>
        {importAvailable ? <Link href={`/subjects/${subjectId}/topics/${topicId}/import`} className={buttonClassNames({ variant: "outline" })}>
          <FileUp aria-hidden="true" className="size-4" />Import from File</Link> :
          <Button variant="outline" disabled aria-describedby="import-paused"><FileUp aria-hidden="true" className="size-4" />Import from File</Button>}
      </div> : topics.length ? <Link href={flashcardEditorHref(subjectId)} className={buttonClassNames({ className: "w-full whitespace-nowrap @[34rem]:w-auto" })}>
        <Plus aria-hidden="true" className="size-4" />Add Flashcard</Link> :
        <Button onClick={() => setCreateTopic(true)}><Plus aria-hidden="true" className="size-4" />Create Topic</Button>}
    </div>
    {topicId && !importAvailable && <p id="import-paused" className="text-sm text-muted">File import is unavailable. You can still create flashcards manually.</p>}
    {!topics.length && <p className="text-sm text-muted">Create a topic before adding a flashcard.</p>}
    <PaginatedCollection {...pagination} items={shown} pageSize={FLASHCARDS_PAGE_SIZE} itemLabel="flashcards" navigationLabel="Flashcards pagination">
        {items => !items.length ? <CollectionEmpty label="flashcards" filtered={Boolean(term) || state.type !== "all" || topicFilter !== "all"} onClear={clear} /> : <FlashcardStudioRows cards={items} showTopicName={!topicId} onView={setView}
          onEdit={card => router.push(flashcardEditorHref(subjectId, topicId, card.id))}
          onDelete={card => { setError(""); setRemove(card); }} />}
      </PaginatedCollection>
    {createTopic && <TopicForm subjectId={subjectId} editor={{ mode: "create" }} onClose={() => setCreateTopic(false)} onSaved={topic => {
      setCreateTopic(false);
      toast({ kind: "success", title: "Topic created", message: topic.name });
      router.refresh();
    }} />}
    {view && <Modal presentation="editorial" open onClose={() => setView(null)} action="view" title="View Flashcard"
      footer={<Button variant="outline" onClick={() => setView(null)}>Close</Button>}>
      <FlashcardDetailsContent card={view} topicName={topicId ? undefined : view.topicName}/>
    </Modal>}
    {remove && <Modal presentation="editorial" open onClose={() => setRemove(null)} action="delete" alert title="Delete Flashcard?"
      description="This permanently removes the flashcard and its associated review records." busy={busy}
      footer={<><button type="button" className={modalCancelClass} disabled={busy} onClick={() => setRemove(null)}>Cancel</button>
        <button type="button" className={modalDangerClass} disabled={busy} onClick={deleteCard}><ModalButtonContent loading={busy} label="Delete Flashcard" loadingLabel="Deleting…" /></button></>}>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{remove.question}</p>
      {error && <p role="alert" className="mt-3 text-sm text-error-text">{error}</p>}
    </Modal>}
  </section>;
}
