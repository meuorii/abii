"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { Button } from "@/components/ui/button";
import { byName, MATERIALS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { TopicCard } from "./workspace-cards";
import { CollectionEmpty, CollectionSearch, CollectionSelect, collectionGrid, toolbarClass, useCollection } from "./workspace-controls";

export type TopicItem = { id: string; name: string; description: string; position: number; updatedAt: string; flashcardCount: number };
type Editor = { mode: "create" | "edit"; topic?: TopicItem };

export function TopicForm({ subjectId, editor, onClose, onSaved }: { subjectId: string; editor: Editor; onClose: () => void; onSaved: (topic: TopicItem) => void }) {
  const [name, setName] = useState(editor?.topic?.name ?? "");
  const [description, setDescription] = useState(editor?.topic?.description ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const unchanged = Boolean(editor?.mode === "edit" && editor.topic && name === editor.topic.name && description === editor.topic.description);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const trimmed = name.normalize("NFKC").trim().replace(/\s+/gu, " ");
    if (!trimmed) return setError("Enter a topic name.");
    if (trimmed.length > 100) return setError("Topic names can be up to 100 characters.");
    if (description.length > 500) return setError("Descriptions can be up to 500 characters.");
    setSaving(true); setError("");
    try {
      const current = editor?.topic;
      const response = await fetch(current ? `/api/subjects/${subjectId}/topics/${current.id}` : `/api/subjects/${subjectId}/topics`, {
        method: current ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", ...(current ? { "If-Match": `"${current.updatedAt}"` } : {}) },
        body: JSON.stringify({ name: trimmed, description: description.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.topic) throw new Error(data.error || "Could not save this topic.");
      onSaved(data.topic as TopicItem);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not connect. Please try again."); }
    finally { setSaving(false); }
  }
  return <Modal presentation="editorial" open onClose={() => !saving && onClose()} action={editor?.mode === "edit" ? "update" : "create"} title={editor?.mode === "edit" ? "Edit Topic" : "Create Topic"} description={editor?.mode === "edit" ? "Update this topic's name or description to keep your study materials organized." : "Create a topic to organize the lessons and flashcards you'll review."} busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={modalCancelClass}>Cancel</button><button type="submit" form="topic-editor" disabled={saving || unchanged} className={modalPrimaryClass}><ModalButtonContent loading={saving} label={editor?.mode === "edit" ? "Save Changes" : "Create Topic"} loadingLabel={editor?.mode === "edit" ? "Saving Changes…" : "Creating Topic…"} /></button></>}>
    <form id="topic-editor" onSubmit={submit} className="space-y-4">
      <label htmlFor="topic-name" className="block text-sm font-semibold text-foreground">Topic Name (Required)
        <input id="topic-name" autoFocus required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Linear Data Structures" className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary-hover/15" />
      </label>
      <label htmlFor="topic-description" className="block text-sm font-semibold text-foreground">Description (Optional)
        <textarea id="topic-description" maxLength={500} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what you'll study in this topic." className="mt-2 min-h-24 w-full rounded-xl sm:min-h-[104px] border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary-hover/15" />
        <span className="mt-1 block text-right text-xs font-normal text-muted">{description.length}/500</span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error-text">{error}</p>}
    </form>
  </Modal>;
}

function DeleteTopicDialog({ subjectId, topic, otherTopics, onClose, onDeleted }: { subjectId: string; topic: TopicItem; otherTopics: TopicItem[]; onClose: () => void; onDeleted: (moved: number) => void }) {
  const availableTopics = otherTopics;
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function remove() {
    if (saving || (topic.flashcardCount > 0 && !destination)) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${subjectId}/topics/${topic.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "If-Match": `"${topic.updatedAt}"` },
        body: JSON.stringify({ confirm: true, ...(destination ? { destinationTopicId: destination } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete this topic.");
      onDeleted(Number(data.movedFlashcardCount ?? 0));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not connect. Please try again."); }
    finally { setSaving(false); }
  }
  const populated = topic.flashcardCount > 0;
  return <Modal presentation="editorial" open onClose={() => !saving && onClose()} action="delete" alert title="Delete This Topic?" description={populated ? `Deleting ${topic.name} will move its ${topic.flashcardCount} ${topic.flashcardCount === 1 ? "flashcard" : "flashcards"} to the topic you choose. Their existing review history will remain associated with those flashcards.` : `Delete the empty topic ${topic.name}? Your subject and its other topics will stay.`} busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={`${modalCancelClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-xs sm:px-4 sm:text-sm`}>Cancel</button><button type="button" disabled={saving || (populated && !destination)} onClick={remove} className={`${modalDangerClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-xs sm:px-4 sm:text-sm`}><ModalButtonContent loading={saving} label={populated ? "Move & Delete" : "Delete Topic"} loadingLabel="Deleting…" /></button></>}>
    <div className="space-y-4">
      {populated ? <label htmlFor="topic-destination" className="block text-sm font-semibold text-foreground">Move Flashcards to Topic
        <select id="topic-destination" value={destination} onChange={(event) => setDestination(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm">
          <option value="">Choose a topic…</option>{availableTopics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {!availableTopics.length && <span className="mt-2 block text-xs font-normal text-error-text">Create another topic first. Flashcards cannot be deleted from this dialog.</span>}
      </label> : <p className="rounded-xl bg-background p-3 text-sm leading-6 text-muted">There are no flashcards to move. Only the topic will be deleted.</p>}
      {error && <p role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error-text">{error}</p>}
    </div>
  </Modal>;
}


export function TopicsSection({ subjectId, topics }: { subjectId: string; topics: TopicItem[] }) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<TopicItem | null>(null);
  const { state, change, clear, toolbar, pagination } = useCollection(`topics:${subjectId}`);
  const router = useRouter();
  const { toast } = useToast();
  const term = state.query.trim().toLowerCase();
  const shown = topics.filter(topic => topic.name.toLowerCase().includes(term)).sort((a, b) =>
    state.sort === "name" ? byName(a, b) : a.position - b.position || a.id.localeCompare(b.id));
  return <section aria-label="Topics" className="space-y-4">
    <div ref={toolbar} className={toolbarClass}>
      <CollectionSearch label="Search topics" value={state.query} onChange={query => change({ query })} />
      <CollectionSelect label="Sort topics" value={state.sort} onChange={sort => change({ sort })}><option value="">Lesson order</option><option value="name">Name A–Z</option></CollectionSelect>
      <Button onClick={() => setEditor({ mode: "create" })}><Plus aria-hidden="true" className="size-4"/>New Topic</Button>
    </div>
    <PaginatedCollection {...pagination} items={shown} pageSize={MATERIALS_PAGE_SIZE} itemLabel="topics" navigationLabel="Topics pagination">
        {items => !items.length ? <CollectionEmpty label="topics" filtered={Boolean(term)} onClear={clear}/> : <div className={collectionGrid.topics}>{items.map((topic, index) => <StaggerItem key={topic.id} index={index} revealOnFocus preserveShownOnReconfigure className="relative focus-within:z-20 has-[[data-options-open]]:z-20">
          <TopicCard topic={topic} subjectId={subjectId} actions={[{ label: "Edit Topic", run: () => setEditor({ mode: "edit", topic }) }, { label: "Delete Topic", run: () => setDeleting(topic) }]} />
        </StaggerItem>)}</div>}
      </PaginatedCollection>
    {editor && <TopicForm subjectId={subjectId} editor={editor} onClose={() => setEditor(null)} onSaved={topic => {
      toast({ kind: "success", title: editor.mode === "edit" ? "Topic updated" : "Topic created", message: topic.name });
      setEditor(null);
      router.refresh();
    }} />}
    {deleting && <DeleteTopicDialog subjectId={subjectId} topic={deleting} otherTopics={topics.filter(topic => topic.id !== deleting.id)} onClose={() => setDeleting(null)} onDeleted={moved => {
      toast({ kind: "success", title: "Topic deleted", message: moved ? `${moved} flashcards moved to the destination topic.` : undefined });
      setDeleting(null);
      router.refresh();
    }} />}
  </section>;
}
