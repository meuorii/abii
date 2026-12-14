
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { Button, buttonClassNames } from "@/components/ui/button";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { useToast } from "@/components/ui/toast-provider";
import { FLASHCARDS_PAGE_SIZE, flashcardCollectionHref, flashcardEditorHref, type FlashcardItem, type FolderOption } from "@/lib/subjects/workspace";
import { FlashcardDetailsContent } from "./flashcard-details-content";
import { DeleteAllFlashcardsDialog } from "./delete-all-flashcards-dialog";
import { FlashcardStudioRows } from "./flashcard-studio-rows";
import { TopicForm } from "./topics-section";
import { CollectionEmpty, CollectionSearch, CollectionSelect, Options, toolbarClass, useCollection } from "./workspace-controls";

type CollectionProps = { subjectId: string; topicId?: string; topics: FolderOption[]; cards: FlashcardItem[]; importAvailable?: boolean };

export function useFlashcardControls(props: CollectionProps) {
  const { subjectId, topicId, topics, cards } = props;
  const collection = useCollection(`cards:${subjectId}:${topicId ?? "all"}`);
  const { state } = collection;
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [deleteAll, setDeleteAll] = useState(false);
  const router = useRouter();
  const term = state.query.trim().toLowerCase();
  const topicFilter = !topicId && (state.filter === "none" || topics.some(topic => topic.id === state.filter)) ? state.filter : "all";
  const filtered = Boolean(term) || state.type !== "all" || topicFilter !== "all";
  const disabledReason = busy || refreshing || deleteAll ? "Wait for the collection to update." :
    !cards.length ? "No flashcards to delete." : filtered ? "Clear search and filters first." : undefined;
  return {
    ...props, ...collection, term, topicFilter, filtered, busy, setBusy, refreshing,
    refresh: () => startTransition(() => router.refresh()),
    deleteAll, setDeleteAll,
    deleteFlashcards: { disabledReason, run: () => { if (!disabledReason) setDeleteAll(true); } },
  };
}

export function FlashcardCollection(props: CollectionProps & { topicId: string }) {
  const controls = useFlashcardControls(props);
  return <FlashcardPanel controls={controls} />;
}

export function FlashcardPanel({ controls }: { controls: ReturnType<typeof useFlashcardControls> }) {
  const { subjectId, topicId, topics, cards, importAvailable, state, change, clear, toolbar, pagination, term, topicFilter,
    filtered, busy, setBusy, refreshing, refresh, deleteAll, setDeleteAll, deleteFlashcards } = controls;
  const [view, setView] = useState<FlashcardItem | null>(null);
  const [remove, setRemove] = useState<FlashcardItem | null>(null);
  const [createTopic, setCreateTopic] = useState(false);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();
  const shown = cards.filter(card => (
    (!term || `${card.question} ${card.answer} ${card.hint}`.toLowerCase().includes(term)) &&
    (state.type === "all" || state.type === card.flashcardType) &&
    (topicId || topicFilter === "all" || (topicFilter === "none" ? !card.topicName : topicFilter === card.topicId))
  ));

  async function deleteCard() {
    if (!remove || busy || refreshing || deleteAll) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${subjectId}/flashcards/${remove.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete this flashcard.");
      toast({ kind: "success", title: "Flashcard deleted" });
      setRemove(null);
      refresh();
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
      {topicId && <Button variant="outline" className="whitespace-nowrap" ref={deleteTrigger} disabled={Boolean(deleteFlashcards.disabledReason)}
        aria-description={deleteFlashcards.disabledReason} onClick={deleteFlashcards.run}>
        <Trash2 aria-hidden="true" className="size-4 shrink-0" />Delete All
      </Button>}
      {topicId ? <Options label="Add Flashcards" className="ml-auto w-full min-w-0 @[34rem]:w-auto"
        triggerContent={<><Plus aria-hidden="true" className="size-4 shrink-0" />Add Flashcards<ChevronDown aria-hidden="true" className="size-4 shrink-0" /></>}
        actions={[
          { label: "Create manually", href: flashcardEditorHref(subjectId, topicId) },
          { label: "Paste & Import", href: `${flashcardCollectionHref(subjectId, topicId)}/paste` },
          { label: "Import from File", href: `${flashcardCollectionHref(subjectId, topicId)}/import`, unavailable: !importAvailable },
        ]} /> : topics.length ? <Link href={flashcardEditorHref(subjectId)} className={buttonClassNames({ className: "w-full whitespace-nowrap @[34rem]:w-auto" })}>
        <Plus aria-hidden="true" className="size-4" />Add Flashcard</Link> :
        <Button onClick={() => setCreateTopic(true)}><Plus aria-hidden="true" className="size-4" />Create Topic</Button>}
    </div>
    {!topics.length && <p className="text-sm text-muted">Create a topic before adding a flashcard.</p>}
    <PaginatedCollection {...pagination} items={shown} pageSize={FLASHCARDS_PAGE_SIZE} itemLabel="flashcards" navigationLabel="Flashcards pagination">
        {items => !items.length ? <CollectionEmpty label="flashcards" filtered={filtered} onClear={clear} /> : <FlashcardStudioRows cards={items} showTopicName={!topicId} onView={setView}
          onEdit={card => router.push(flashcardEditorHref(subjectId, topicId, card.id))}
          onDelete={card => { if (!refreshing && !deleteAll) { setError(""); setRemove(card); } }} />}
      </PaginatedCollection>
    {deleteAll && <DeleteAllFlashcardsDialog key={`${subjectId}:${topicId}`} subjectId={subjectId} topicId={topicId}
      busy={busy} setBusy={setBusy} onClose={() => {
        setDeleteAll(false);
        if (topicId) requestAnimationFrame(() => deleteTrigger.current?.focus({ preventScroll: true }));
      }} onDeleted={deleted => {
        setDeleteAll(false);
        clear();
        refresh();
        toast({ kind: "success", title: `${deleted} ${deleted === 1 ? "flashcard" : "flashcards"} deleted` });
        if (topicId) requestAnimationFrame(() => toolbar.current?.querySelector("input")?.focus({ preventScroll: true }));
      }} />}
    {createTopic && <TopicForm subjectId={subjectId} editor={{ mode: "create" }} onClose={() => setCreateTopic(false)} onSaved={topic => {
      setCreateTopic(false);
      toast({ kind: "success", title: "Topic created", message: topic.name });
      refresh();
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
