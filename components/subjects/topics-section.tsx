"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SkeletonRegion } from "@/components/ui/skeleton";
import { getCollectionLoadingPresentation, isCollectionScopeLoaded } from "@/components/ui/collection-loading-state";
import { UnknownCollectionPlaceholder } from "@/components/ui/skeleton-collection";
import { BookOpen, ChevronRight, Ellipsis, FolderInput, FolderOpen, FolderPlus, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { MasteryProgressBar } from "@/components/progress/mastery-progress-bar";
import { PaginatedCollection } from "@/components/ui/paginated-collection";

export type TopicItem = { id: string; subjectId: string; folderId?: string | null; name: string; description: string; position: number; createdAt: string; updatedAt: string; flashcardCount: number; usableFlashcardCount?: number; masteredCount?: number; completedRequirements?: number; totalRequirements?: number; progress?: number; metrics?: { flashcardCount: number; usableFlashcardCount?: number; reviewedFlashcardCount?: number; masteredFlashcardCount?: number; dueFlashcardCount?: number; correctAnswerCount?: number; incorrectAnswerCount?: number; completedRequirements?: number; totalRequirements?: number; masteryPercentage?: number } };
export type FolderItem = { id: string; name: string; description: string; position: number; updatedAt: string; topicCount: number; flashcardCount: number };
type Editor = { mode: "create" | "edit"; topic?: TopicItem; folderId?: string } | null;

function TopicForm({ subjectId, editor, folders, onClose, onSaved }: { subjectId: string; editor: Editor; folders: FolderItem[]; onClose: () => void; onSaved: (topic: TopicItem) => void }) {
  const [name, setName] = useState(editor?.topic?.name ?? "");
  const [description, setDescription] = useState(editor?.topic?.description ?? "");
  const [folderId, setFolderId] = useState(editor?.topic?.folderId ?? editor?.folderId ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const unchanged = Boolean(editor?.mode === "edit" && editor.topic && name === editor.topic.name && description === editor.topic.description && folderId === (editor.topic.folderId ?? ""));
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        body: JSON.stringify({ name: trimmed, description: description.trim(), folderId: folderId || null }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.topic) throw new Error(data.error || "Could not save this topic.");
      onSaved(data.topic as TopicItem);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not connect. Please try again."); }
    finally { setSaving(false); }
  }
  return <Modal open onClose={() => !saving && onClose()} action={editor?.mode === "edit" ? "update" : "create"} title={editor?.mode === "edit" ? "Edit Topic" : "Add a New Topic"} description={editor?.mode === "edit" ? "Update this topic's name, description, or folder to keep your study materials organized." : "Create a topic to organize the lessons and flashcards you'll review."} busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={modalCancelClass}>Cancel</button><button type="submit" form="topic-editor" disabled={saving || unchanged} className={modalPrimaryClass}><ModalButtonContent loading={saving} label={editor?.mode === "edit" ? "Save Changes" : "Add Topic"} loadingLabel={editor?.mode === "edit" ? "Saving Changes…" : "Creating Topic…"} /></button></>}>
    <form id="topic-editor" onSubmit={submit} className="space-y-4">
      <label htmlFor="topic-name" className="block text-sm font-semibold text-foreground">Topic Name (Required)
        <input id="topic-name" autoFocus required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Linear Data Structures" className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary-hover/15" />
      </label>
      <label htmlFor="topic-description" className="block text-sm font-semibold text-foreground">Description (Optional)
        <textarea id="topic-description" maxLength={500} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what you'll study in this topic." className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary-hover/15" />
        <span className="mt-1 block text-right text-xs font-normal text-muted">{description.length}/500</span>
      </label>
      <label htmlFor="topic-folder" className="block text-sm font-semibold text-foreground">Folder (Optional)<select id="topic-folder" value={folderId} onChange={event => setFolderId(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm"><option value="">Unfiled Topics</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select><span className="mt-1 block text-xs font-normal text-muted">Choose a folder for this topic, or leave it in Unfiled Topics.</span></label>
      {error && <p role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error-text">{error}</p>}
    </form>
  </Modal>;
}

function FolderDialog({ subjectId, folder, deleting, onClose, onSaved }: { subjectId: string; folder?: FolderItem; deleting?: boolean; onClose: () => void; onSaved: (folder?: FolderItem, movedTopicCount?: number) => void }) {
  const [name, setName] = useState(folder?.name ?? "");
  const [description, setDescription] = useState(folder?.description ?? "");
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); const normalized = name.normalize("NFKC").trim().replace(/\s+/gu, " ");
    if (!deleting && (!normalized || normalized.length > 100)) return setError("Use a folder name between 1 and 100 characters.");
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${subjectId}/folders${folder ? `/${folder.id}` : ""}`, { method: deleting ? "DELETE" : folder ? "PATCH" : "POST", headers: { "Content-Type": "application/json", ...(folder ? { "If-Match": `"${folder.updatedAt}"` } : {}) }, body: JSON.stringify(deleting ? { confirm: true } : { name: normalized, description: description.trim() }) });
      const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Couldn’t save this folder. Check your connection and try again."); onSaved(data.folder, Number(data.movedTopicCount ?? 0));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not connect. Please try again."); } finally { setSaving(false); }
  }
  return <Modal open onClose={() => !saving && onClose()} action={deleting ? "delete" : folder ? "update" : "create"} alert={deleting} title={deleting ? "Delete Topic Folder?" : folder ? "Edit Topic Folder" : "Create a Topic Folder"} description={deleting ? folder?.topicCount ? `Deleting “${folder.name}” will move its ${folder.topicCount} ${folder.topicCount === 1 ? "topic" : "topics"} to Unfiled Topics. Their flashcards and study progress will stay with the topics.` : `Delete the empty folder “${folder?.name}”? Your subject and other folders will stay.` : folder ? "Update this folder’s name or description. Its topics will stay in the folder." : "Group related topics into one folder to keep your lessons and flashcards organized."} busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={modalCancelClass}>Cancel</button><button type="submit" form="folder-form" disabled={saving || (!deleting && Boolean(folder) && name.trim() === folder?.name && description.trim() === folder?.description)} className={`${deleting ? modalDangerClass : modalPrimaryClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap`}><ModalButtonContent loading={saving} label={deleting ? "Delete Folder" : folder ? "Save Changes" : "Create Folder"} loadingLabel={deleting ? "Deleting Folder…" : folder ? "Saving Changes…" : "Creating Folder…"} /></button></>}>
    <form id="folder-form" onSubmit={submit} className="space-y-4">{deleting ? <p className="break-words font-semibold">{folder?.name}</p> : <><label htmlFor="folder-name" className="block text-sm font-semibold text-foreground">Folder Name (Required)<input id="folder-name" autoComplete="off" autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Prelims, Midterms, Finals" className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-hover/20" /></label><label htmlFor="folder-description" className="block text-sm font-semibold text-foreground">Description (Optional)<textarea id="folder-description" maxLength={500} rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder="What topics will you organize in this folder?" className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-hover/20" /></label></>}{error && <p role="alert" className="text-sm text-error-text">{error}</p>}</form>
  </Modal>;
}

function MoveTopicDialog({ subjectId, topic, folders, onClose, onMoved }: { subjectId: string; topic: TopicItem; folders: FolderItem[]; onClose: () => void; onMoved: (destination: string) => void }) {
  const [destination, setDestination] = useState(topic.folderId ?? "");
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  async function move() {
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/subjects/${subjectId}/topics/${topic.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", "If-Match": `"${topic.updatedAt}"` }, body: JSON.stringify({ folderId: destination || null }) });
      const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Could not move this topic.");
      onMoved(folders.find(folder => folder.id === destination)?.name ?? "Unfiled Topics");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not connect. Please try again."); } finally { setSaving(false); }
  }
  const currentLocation = folders.find(folder => folder.id === (topic.folderId ?? ""))?.name ?? "Unfiled Topics";
  return <Modal open onClose={() => !saving && onClose()} action="update" title="Move Topic" description="Choose where to move this topic. Its flashcards and study progress will stay with it." busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving || destination === (topic.folderId ?? "")} onClick={move} className={`${modalPrimaryClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap`}><ModalButtonContent loading={saving} label="Move Topic" loadingLabel="Moving Topic…" /></button></>}>
    <p className="break-words font-semibold text-foreground">{topic.name}</p>
    <p className="mt-1 text-xs text-muted">Current location: {currentLocation}</p>
    <label htmlFor="move-folder" className="mt-4 block text-sm font-semibold">Move to Folder<select id="move-folder" value={destination} onChange={event => setDestination(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3"><option value="">Unfiled Topics</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label>
    <p className="mt-2 text-xs text-muted">New location: {folders.find(folder => folder.id === destination)?.name ?? "Unfiled Topics"}</p>
    {error && <p role="alert" className="mt-3 text-sm text-error-text">{error}</p>}
  </Modal>;
}

function DeleteTopicDialog({ subjectId, topic, otherTopics, onClose, onDeleted }: { subjectId: string; topic: TopicItem; otherTopics: TopicItem[]; onClose: () => void; onDeleted: (moved: number) => void }) {
  const [availableTopics, setAvailableTopics] = useState(otherTopics);
  const hasOtherTopics = otherTopics.length > 0;
  useEffect(() => {
    if (hasOtherTopics) return;
    let active = true;
    void fetch(`/api/subjects/${subjectId}/topics`, { cache: "no-store" }).then(response => response.json()).then(data => {
      if (active && Array.isArray(data.topics)) setAvailableTopics(data.topics.filter((item: TopicItem) => item.id !== topic.id));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [hasOtherTopics, subjectId, topic.id]);
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function remove() {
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
  return <Modal open onClose={() => !saving && onClose()} action="delete" alert title="Delete This Topic?" description={populated ? `Deleting ${topic.name} will move its ${topic.flashcardCount} ${topic.flashcardCount === 1 ? "flashcard" : "flashcards"} to the topic you choose. Their existing review history will remain associated with those flashcards.` : `Delete the empty topic ${topic.name}? Your subject and its other topics will stay.`} busy={saving} footer={<><button type="button" disabled={saving} onClick={onClose} className={`${modalCancelClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-xs sm:px-4 sm:text-sm`}>Cancel</button><button type="button" disabled={saving || (populated && !destination)} onClick={remove} className={`${modalDangerClass} inline-flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-xs sm:px-4 sm:text-sm`}><ModalButtonContent loading={saving} label={populated ? "Move & Delete" : "Delete Topic"} loadingLabel="Deleting…" /></button></>}>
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

function TopicCard({ topic, lessonNumber, onEdit, onMove, onDelete }: { topic: TopicItem; lessonNumber?: number; onEdit: () => void; onMove: () => void; onDelete: () => void }) {
  return <article className="group min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-[0_2px_10px_rgba(92,49,66,.025)] transition hover:border-border hover:shadow-[0_8px_28px_rgba(92,49,66,.07)] sm:p-5">
    <div className="flex min-w-0 items-start gap-3">
      <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary-surface text-primary">{lessonNumber ? <span className="text-sm font-bold tabular-nums">{String(lessonNumber).padStart(2, "0")}</span> : <FolderOpen className="h-5 w-5" />}</span>
      <div className="min-w-0 flex-1"><h3 className="break-words font-bold text-foreground">{topic.name}</h3>{topic.description && <p className="mt-1 line-clamp-2 break-words text-sm leading-5 text-muted">{topic.description}</p>}</div>
    </div>
    <div className="mt-3 space-y-3">
      <p className="text-sm font-medium text-muted">{topic.flashcardCount} {topic.flashcardCount === 1 ? "flashcard" : "flashcards"}</p>
      <MasteryProgressBar label="Mastery" ariaLabel={`${topic.name} mastery progress`} progress={topic.progress ?? topic.metrics?.masteryPercentage ?? 0} />
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Edit ${topic.name}`} onClick={onEdit} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Pencil className="h-4 w-4" /></button>
        <button type="button" aria-label={`Move ${topic.name}`} onClick={onMove} className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-secondary-surface focus-visible:ring-2 focus-visible:ring-primary-hover"><FolderInput className="h-4 w-4" /></button><button type="button" aria-label={`Delete ${topic.name}`} onClick={onDelete} className="grid h-10 w-10 place-items-center rounded-lg text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Trash2 className="h-4 w-4" /></button>
        <Link href={`/subjects/${topic.subjectId}/topics/${topic.id}`} className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-background px-3 text-sm font-semibold text-primary transition hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">View topic <ChevronRight aria-hidden="true" className="h-4 w-4" /></Link>
      </div>
    </div>
  </article>;
}

export function TopicsSection({ subjectId, folderId }: { subjectId: string; folderId?: string }) {
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loadErrorScope, setLoadErrorScope] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor>(null);
  const [deleting, setDeleting] = useState<TopicItem | null>(null);
  const [moving, setMoving] = useState<TopicItem | null>(null);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [folderDialog, setFolderDialog] = useState<{ folder?: FolderItem; deleting?: boolean } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [topicOrder, setTopicOrder] = useState<"position" | "name">(folderId ? "position" : "name");
  const { toast } = useToast();
  const router = useRouter();
  const load = useCallback(async () => {
    const requestScope = `${subjectId}:${folderId ?? "all"}`;
    setLoading(true); setLoadError("");
    try {
      const [response, folderResponse] = await Promise.all([fetch(`/api/subjects/${subjectId}/topics${folderId ? `?folderId=${folderId}` : ""}`, { cache: "no-store" }), fetch(`/api/subjects/${subjectId}/folders`, { cache: "no-store" })]);
      const data = await response.json().catch(() => ({}));
      const folderData = await folderResponse.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(data.topics)) throw new Error(data.error || "Topics could not be loaded.");
      if (!folderResponse.ok || !Array.isArray(folderData.folders)) throw new Error(folderData.error || "Folders could not be loaded.");
      setTopics(data.topics as TopicItem[]);
      setFolders(folderData.folders as FolderItem[]);
      setLoadedScope(requestScope);
      setLoadErrorScope(null);
    } catch (cause) { setLoadError(cause instanceof Error ? cause.message : "Topics could not be loaded."); setLoadErrorScope(requestScope); }
    finally { setLoading(false); }
  }, [subjectId, folderId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!folderId) return;
    const open = () => setEditor({ mode: "create", folderId: folderId === "unfiled" ? undefined : folderId });
    window.addEventListener("abii:add-folder-topic", open);
    return () => window.removeEventListener("abii:add-folder-topic", open);
  }, [folderId]);
  function saved(topic: TopicItem) {
    setTopics((current) => editor?.mode === "edit" ? current.map((item) => item.id === topic.id ? topic : item) : [...current, topic].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)));
    toast({ kind: "success", title: editor?.mode === "edit" ? "Topic Updated" : "Topic Created", message: editor?.mode === "edit" ? "Topic updated! Your changes have been saved." : "Topic created! You can now add flashcards to start studying." });
    setEditor(null); void load(); router.refresh();
  }
  function removed(moved: number) {
    toast({ kind: "success", title: "Topic Deleted", message: moved ? `${moved} flashcards and their study history were moved to the selected topic.` : "The empty topic was deleted. Your subject and other topics are unchanged." });
    setDeleting(null); void load(); router.refresh();
  }
  async function reorder(folder: FolderItem, position: number) {
    try { const response = await fetch(`/api/subjects/${subjectId}/folders/${folder.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", "If-Match": `"${folder.updatedAt}"` }, body: JSON.stringify({ position }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await load(); } catch (cause) { toast({ kind: "error", title: "Couldn’t move folder", message: cause instanceof Error ? cause.message : "Please try again." }); }
  }
  const query = search.trim().toLowerCase();
  const currentScope = `${subjectId}:${folderId ?? "all"}`;
  const hasLoadedSuccessfully = isCollectionScopeLoaded(loadedScope, currentScope);
  const scopedLoadError = loadErrorScope === currentScope ? loadError : "";
  const loadingPresentation = getCollectionLoadingPresentation(hasLoadedSuccessfully, Boolean(scopedLoadError));
  const matching = (topic: TopicItem) => !query || topic.name.toLowerCase().includes(query) || topic.description.toLowerCase().includes(query);
  const orderedTopics = [...topics].sort((a,b) => topicOrder === "name" ? a.name.localeCompare(b.name) : a.position - b.position || a.name.localeCompare(b.name));
  const cards = (items: TopicItem[]) => <div className={`grid min-w-0 grid-cols-1 gap-3 ${folderId ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>{items.map((topic,index) => <ScrollReveal key={topic.id} className="min-w-0"><TopicCard topic={topic} lessonNumber={folderId ? index + 1 : undefined} onEdit={() => setEditor({ mode: "edit", topic })} onMove={() => setMoving(topic)} onDelete={() => setDeleting(topic)} /></ScrollReveal>)}</div>;
  return <section aria-labelledby="topics-heading" aria-busy={loading && hasLoadedSuccessfully} className="min-w-0 space-y-5">
    {loading && hasLoadedSuccessfully && <span role="status" className="sr-only">Refreshing topics…</span>}
    {folderId && <div><h2 id="topics-heading" className="text-lg font-bold text-foreground">Topics in this folder</h2><p className="mt-1 text-sm text-muted">Numbered by their current lesson order.</p></div>}
    {!folderId && <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0"><h2 id="topics-heading" className="text-lg font-bold tracking-[-0.035em] text-foreground">Folders &amp; Topics <span className="ml-1 text-sm font-medium text-muted">{loading ? "…" : topics.length}</span></h2><p className="mt-1 text-sm text-muted">Organize your topics into folders to keep your study materials easy to find.</p></div>
    </div>}
    <div className={`grid min-w-0 gap-2 ${folderId ? "grid-cols-2 sm:grid-cols-12" : "grid-cols-12 sm:grid-cols-12"}`}>
      <label className={`relative block min-w-0 ${folderId ? "col-span-2 sm:col-span-6" : "col-span-8 sm:col-span-6"}`}><span className="sr-only">Find a topic</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Find a topic..." className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-hover/15" /></label>
      <label className="sr-only" htmlFor="topic-order">Topic Order</label><select id="topic-order" value={topicOrder} onChange={event => setTopicOrder(event.target.value as "position" | "name")} className={`min-h-11 min-w-0 rounded-xl border border-border bg-surface px-2 text-xs text-foreground sm:px-3 sm:text-sm ${folderId ? "col-span-1 sm:col-span-3" : "col-span-4 sm:col-span-2"}`}><option value="position">Lesson order</option><option value="name">Name A–Z</option></select>
      {!folderId && <button type="button" onClick={() => setFolderDialog({})} className="col-span-6 inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-border px-2 text-xs font-semibold text-primary hover:bg-background sm:col-span-2 sm:text-sm"><FolderPlus aria-hidden="true" className="h-4 w-4" />New Folder</button>}
      <button type="button" onClick={() => setEditor({ mode: "create", ...(folderId ? { folderId: folderId === "unfiled" ? undefined : folderId } : {}) })} className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl bg-primary px-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:text-sm ${folderId ? "col-span-1 sm:col-span-3" : "col-span-6 sm:col-span-2"}`}><Plus aria-hidden="true" className="h-4 w-4"/>New Topic</button>
    </div>
    {loadingPresentation === "initial-skeleton" ? <SkeletonRegion label="Loading topics" className="rounded-2xl border border-border bg-surface p-4 sm:p-5"><UnknownCollectionPlaceholder /></SkeletonRegion>
      : scopedLoadError ? <div role="alert" className="rounded-2xl border border-border bg-surface p-6 text-center"><p className="font-semibold text-foreground">Topics couldn’t load.</p><p className="mt-1 text-sm text-muted">{scopedLoadError}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-primary hover:bg-background"><RefreshCw aria-hidden="true" className="h-4 w-4" />Try again</button></div>
    : folderId ? (orderedTopics.filter(matching).length ? <PaginatedCollection items={orderedTopics.filter(matching)} pageSize={3} itemLabel="topics" navigationLabel="Topic folder pagination">{pageItems => cards(pageItems)}</PaginatedCollection> : topics.length ? <div className="rounded-xl border border-dashed p-6 text-center"><p>No matching topics found.</p><button onClick={() => setSearch("")} className="mt-2 min-h-11 text-sm font-semibold text-primary underline">Clear Search</button></div> : <div className="rounded-2xl border border-dashed border-border p-8 text-center"><p className="font-bold text-foreground">No topics in this folder yet.</p><p className="mt-1 text-sm text-muted">Add your first topic to start organizing your lessons.</p><button onClick={() => setEditor({ mode: "create", folderId: folderId === "unfiled" ? undefined : folderId })} className="mt-4 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Add Topic</button></div>) : topics.length || folders.length ? <div className="space-y-4">{folders.map((folder, index) => { const folderMatch = query && folder.name.toLowerCase().includes(query); const items = orderedTopics.filter(topic => topic.folderId === folder.id && (folderMatch || matching(topic))); if (query && !folderMatch && !items.length) return null; const open = Boolean(query) || (expanded[folder.id] ?? true); return <ScrollReveal key={folder.id}><section className="min-w-0 rounded-2xl border border-border bg-background p-3 sm:p-4"><div className="flex items-start gap-2"><button type="button" aria-expanded={open} aria-controls={`folder-${folder.id}`} onClick={() => setExpanded(current => ({ ...current, [folder.id]: !open }))} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left font-bold text-foreground"><ChevronRight className={`h-5 w-5 shrink-0 ${open ? "rotate-90" : ""}`} /><FolderOpen className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 break-words">{folder.name}<span className="block text-xs font-normal text-muted">{folder.topicCount} topics · {folder.flashcardCount} flashcards</span></span></button><details className="relative"><summary aria-label={`Options for ${folder.name}`} className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-primary"><Ellipsis aria-hidden={true} className="h-5 w-5" /></summary><div className="absolute right-0 z-10 w-40 rounded-xl border bg-surface p-1 shadow-lg">{[["Add Topic", () => setEditor({ mode: "create", folderId: folder.id })], ["Rename Folder", () => setFolderDialog({ folder })], ["Edit Description", () => setFolderDialog({ folder })], ["Move Folder Up", () => void reorder(folder, index - 1)], ["Move Folder Down", () => void reorder(folder, index + 1)], ["Delete Folder", () => setFolderDialog({ folder, deleting: true })]].map(([label, action], i) => <button key={String(label)} type="button" disabled={(i === 3 && index === 0) || (i === 4 && index === folders.length - 1)} onClick={action as () => void} className="block min-h-11 w-full rounded px-2 text-left text-sm hover:bg-secondary-surface disabled:opacity-40">{label as string}</button>)}</div></details></div><div id={`folder-${folder.id}`} hidden={!open} className="mt-3 space-y-3">{items.length ? <PaginatedCollection items={items} pageSize={3} itemLabel="topics" navigationLabel={`${folder.name} topic pagination`}>{pageItems => cards(pageItems)}</PaginatedCollection> : <p className="text-sm text-muted">No topics yet. Add a topic to start organizing.</p>}<button type="button" onClick={() => setEditor({ mode: "create", folderId: folder.id })} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-secondary-surface">+ Add Topic</button></div></section></ScrollReveal>; })}{orderedTopics.filter(topic => !topic.folderId && matching(topic)).length > 0 && <section>{folders.length > 0 && <h3 className="mb-3 font-bold text-foreground">Unfiled Topics</h3>}<PaginatedCollection items={orderedTopics.filter(topic => !topic.folderId && matching(topic))} pageSize={3} itemLabel="topics" navigationLabel="Unfiled topics pagination">{pageItems => cards(pageItems)}</PaginatedCollection></section>}{query && !folders.some(folder => folder.name.toLowerCase().includes(query) || topics.some(topic => topic.folderId === folder.id && matching(topic))) && !topics.some(topic => !topic.folderId && matching(topic)) && <div><p>No matching topics found.</p><button type="button" onClick={() => setSearch("")} className="min-h-11 text-primary underline">Clear search</button></div>}</div>
      : <div className="rounded-2xl border border-dashed border-border bg-background px-5 py-10 text-center"><span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary-surface text-primary"><BookOpen className="h-7 w-7" /></span><h3 className="mt-4 font-bold text-foreground">A new way to organize this subject</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Create a topic for a chapter or idea, then add flashcards right inside it. Your existing subject cards remain under All Flashcards.</p><button type="button" onClick={() => setEditor({ mode: "create" })} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"><Plus aria-hidden="true" className="h-4 w-4" />Create your first topic</button></div>}
    {editor && <TopicForm subjectId={subjectId} editor={editor} folders={folders} onClose={() => setEditor(null)} onSaved={saved} />}
    {folderDialog && <FolderDialog subjectId={subjectId} {...folderDialog} onClose={() => setFolderDialog(null)} onSaved={(createdFolder, movedTopicCount = 0) => { if (!folderDialog.folder && createdFolder) setExpanded(current => ({ ...current, [createdFolder.id]: true })); toast({ kind: "success", title: folderDialog.deleting ? "Topic Folder Deleted" : folderDialog.folder ? "Topic Folder Updated" : "Topic Folder Created", message: folderDialog.deleting ? movedTopicCount ? `${movedTopicCount} ${movedTopicCount === 1 ? "topic was" : "topics were"} moved to Unfiled Topics. Their flashcards and study progress are kept.` : "The empty folder was deleted. Your topics and study progress are unchanged." : folderDialog.folder ? "Your folder changes have been saved." : "Folder created! You can now add topics or move existing topics into it." }); setFolderDialog(null); void load(); router.refresh(); }} />}
    {moving && <MoveTopicDialog subjectId={subjectId} topic={moving} folders={folders} onClose={() => setMoving(null)} onMoved={(destination) => { setMoving(null); toast({ kind: "success", title: "Topic moved", message: `Topic moved! You can now find it in ${destination}.` }); void load(); }} />}
    {deleting && <DeleteTopicDialog subjectId={subjectId} topic={deleting} otherTopics={topics.filter((item) => item.id !== deleting.id)} onClose={() => setDeleting(null)} onDeleted={removed} />}
  </section>;
}
