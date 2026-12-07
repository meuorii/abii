"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { SubjectFolderCreateModal } from "@/components/subjects/subject-folder-create-modal";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { Button } from "@/components/ui/button";
import { byName, MATERIALS_PAGE_SIZE, type FolderItem } from "@/lib/subjects/workspace";
import { FolderCard } from "./workspace-cards";
import { CollectionEmpty, CollectionSearch, CollectionSelect, collectionGrid, toolbarClass, useCollection } from "./workspace-controls";

export function SubjectFoldersOverview({ folders, ownerScope }: { folders: FolderItem[]; ownerScope: string }) {
  const { state, change, clear, toolbar, pagination } = useCollection(`library-folders:${ownerScope}`);
  const [form, setForm] = useState<FolderItem | false>(false);
  const [deleting, setDeleting] = useState<FolderItem | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [addingFolder, setAddingFolder] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  function edit(folder: FolderItem) {
    setForm(folder); setName(folder.name); setDescription(folder.description); setError("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/subject-folders/${form.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json", "If-Match": `"${form.updatedAt}"` },
        body: JSON.stringify({ name, description }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast({ kind: "success", title: "Folder updated", message: name });
      setForm(false); router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save folder.");
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/subject-folders/${deleting.id}`, {
        method: "DELETE", headers: { "Content-Type": "application/json", "If-Match": `"${deleting.updatedAt}"` },
        body: JSON.stringify({ confirm: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDeleting(null);
      toast({ kind: "success", title: "Folder deleted", message: `${data.movedSubjectCount} subjects moved to Unfiled Subjects.` });
      router.refresh();
    } catch (cause) {
      toast({ kind: "error", title: "Could not delete folder", message: cause instanceof Error ? cause.message : "Try again." });
    } finally { setBusy(false); }
  }


  const term = state.query.trim().toLowerCase();
  const shown = folders.filter(folder => folder.name.toLowerCase().includes(term)).sort((a, b) => state.sort === "desc" ? byName(b, a) : byName(a, b));
  return <section className="space-y-4" aria-label="Subject folders">
    <div ref={toolbar} className={toolbarClass}>
      <CollectionSearch label="Search folders" value={state.query} onChange={query => change({ query })} />
      <CollectionSelect label="Sort folders" value={state.sort} onChange={sort => change({ sort })}><option value="">Name A–Z</option><option value="desc">Name Z–A</option></CollectionSelect>
      <Button onClick={() => setAddingFolder(true)}><Plus aria-hidden="true" className="size-4"/>New Folder</Button>
    </div>
    <PaginatedCollection {...pagination} items={shown} pageSize={MATERIALS_PAGE_SIZE} itemLabel="folders" navigationLabel="Folders pagination">
        {items => !items.length ? <CollectionEmpty label="folders" filtered={Boolean(term)} onClear={clear} /> : <div className={collectionGrid.folders}>{items.map((folder, index) => <StaggerItem key={folder.id} index={index} revealOnFocus preserveShownOnReconfigure className="relative focus-within:z-20 has-[[data-options-open]]:z-20">
          <FolderCard folder={folder} actions={[{ label: "Edit Folder", run: () => edit(folder) }, { label: "Delete Folder", run: () => setDeleting(folder) }]} />
        </StaggerItem>)}</div>}
      </PaginatedCollection>
    {addingFolder && <SubjectFolderCreateModal onClose={() => setAddingFolder(false)} onCreated={() => setAddingFolder(false)} />}
    {form !== false && <Modal presentation="editorial" open onClose={() => { if (!busy) setForm(false); }} action="update" title="Edit Folder" description="Organize related subjects into one folder." busy={busy} footer={<><button type="button" disabled={busy} onClick={() => setForm(false)} className={modalCancelClass}>Cancel</button><button type="submit" form="sf-form" disabled={busy} aria-busy={busy} className={modalPrimaryClass}><ModalButtonContent loading={busy} label="Save Changes" loadingLabel="Saving Changes…" /></button></>}>
      <form id="sf-form" onSubmit={save} className="space-y-4"><label className="block text-sm font-semibold">Folder Name<input required maxLength={100} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. 1st Year — 1st Semester" className="mt-1.5 min-h-12 w-full rounded-xl border border-border px-4 outline-none focus:border-primary" /></label><label className="block text-sm font-semibold">Description (Optional)<textarea maxLength={500} value={description} onChange={event => setDescription(event.target.value)} placeholder="What subjects will you keep here?" className="mt-1.5 min-h-24 sm:min-h-[104px] w-full rounded-xl border border-border p-3 outline-none focus:border-primary" /></label>{error && <p role="alert" className="text-sm text-error-text">{error}</p>}</form>
    </Modal>}
    {deleting && <Modal presentation="editorial" open onClose={() => { if (!busy) setDeleting(null); }} action="delete" alert title="Delete Folder?" description={`This folder contains ${deleting.subjectCount} subjects. Deleting it will move those subjects to No folder. Your topics, flashcards, and study progress will remain safe.`} busy={busy} footer={<><button type="button" disabled={busy} onClick={() => setDeleting(null)} className={modalCancelClass}>Cancel</button><button type="button" disabled={busy} onClick={() => void remove()} aria-busy={busy} className={modalDangerClass}><ModalButtonContent loading={busy} label="Delete Folder" loadingLabel="Deleting Folder…" /></button></>}><p className="text-sm">{deleting.name}</p></Modal>}
  </section>;
}
