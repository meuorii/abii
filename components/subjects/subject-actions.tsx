
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { useToast } from "@/components/ui/toast-provider";
import type { FolderOption } from "@/lib/subjects/workspace";
import { TransferLocation } from "./transfer-location";
import { controlClass, Options } from "./workspace-controls";

type Mode = "rename" | "move" | "delete";
const labels = { rename: "Rename Subject", move: "Move Subject", delete: "Delete Subject" };

export function SubjectActions({ subject, folders, afterDelete, deleteFlashcards }: {
  subject: { id: string; name: string; subjectFolderId: string | null };
  folders: FolderOption[];
  afterDelete?: string;
  deleteFlashcards?: { run: () => void; disabledReason?: string };
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  return <>
    <Options label={`Options for ${subject.name}`} actions={[
      { label: labels.rename, run: () => setMode("rename") },
      { label: labels.move, run: () => setMode("move") },
      ...(deleteFlashcards ? [{ label: "Delete All Flashcards", ...deleteFlashcards }] : []),
      { label: labels.delete, run: () => setMode("delete") },
    ]} />
    {mode && <SubjectActionDialog mode={mode} subject={subject} folders={folders} afterDelete={afterDelete} onClose={() => setMode(null)} />}
  </>;
}

function SubjectActionDialog({ mode, subject, folders, afterDelete, onClose }: {
  mode: Mode;
  subject: { id: string; name: string; subjectFolderId: string | null };
  folders: FolderOption[];
  afterDelete?: string;
  onClose: () => void;
}) {
  const original = subject.subjectFolderId ?? "";
  const [name, setName] = useState(subject.name);
  const [destination, setDestination] = useState(original);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();
  const deleting = mode === "delete";
  const moving = mode === "move";
  const label = deleting || moving ? labels[mode] : "Save Changes";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/subjects/${subject.id}`, deleting ? { method: "DELETE" } : {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(moving ? { subjectFolderId: destination || null } : { name: name.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Try again.");
      toast({ kind: "success", title: deleting ? "Subject deleted" : moving ? "Subject moved" : "Subject renamed" });
      onClose();
      if (deleting && afterDelete) router.replace(afterDelete);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <Modal presentation="editorial" open onClose={onClose} action={deleting ? "delete" : "update"} alert={deleting} busy={busy}
    title={deleting ? "Delete Subject?" : labels[mode]}
    description={deleting ? "This permanently deletes the subject, its topics, flashcards, and associated review records." : moving ? "Choose a new location for this subject." : "Update the subject name in your study library."}
    footer={<><button type="button" className={modalCancelClass} disabled={busy} onClick={onClose}>Cancel</button>
      <button type="submit" form="subject-action" className={deleting ? modalDangerClass : modalPrimaryClass}
        disabled={busy || (moving && destination === original) || (mode === "rename" && (!name.trim() || name.trim() === subject.name))}>
        <ModalButtonContent loading={busy} label={label} loadingLabel={deleting ? "Deleting…" : "Saving…"} />
      </button></>}>
    <form id="subject-action" onSubmit={submit} className="space-y-3">
      {deleting ? <p className="[overflow-wrap:anywhere] font-semibold">{subject.name}</p> :
        moving ? <TransferLocation kind="subject" name={subject.name} current={folders.find(folder => folder.id === original)?.name ?? "No folder"}
          value={destination} onChange={setDestination} id="subject-destination" options={folders} /> :
        <label className="block text-sm font-semibold">Subject name<input value={name} onChange={event => setName(event.target.value)}
          required maxLength={100} className={`${controlClass} mt-1.5 w-full`} /></label>}
      {error && <p role="alert" className="text-sm text-error-text">{error}</p>}
    </form>
  </Modal>;
}
