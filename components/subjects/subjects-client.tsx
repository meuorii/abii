"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { notifyAchievementActivity } from "@/lib/badges/client-sync";
import { notifyStateChanged } from "@/components/notifications/notification-context";
import type { FolderOption, SubjectItem } from "@/lib/subjects/workspace";

export function AddSubjectModal({ onClose, onCreated, subjectFolderId, subjectFolders=[] }: { onClose: () => void; onCreated: (subject: SubjectItem) => void; subjectFolderId?: string | null; subjectFolders?:FolderOption[] }) {
 const [name,setName]=useState(""); const [selectedFolder,setSelectedFolder]=useState(subjectFolderId??""); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const router=useRouter();
 async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (saving) return;
  const trimmedName = name.trim();
  if (!trimmedName) { setError("Enter a subject name to continue."); document.getElementById("subject-name")?.focus(); return; }
  setSaving(true); setError("");
  try {
   const response = await fetch("/api/subjects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmedName, subjectFolderId: selectedFolder || null }) });
   const data = await response.json().catch(() => ({}));
   if (!response.ok) throw new Error(data?.error || data?.message || "Couldn’t create the subject. Check your connection and try again.");
   const raw = data?.subject ?? data?.data?.subject ?? data;
   const subjectId = String(raw?.id ?? raw?._id ?? "");
   if (!subjectId) throw new Error("The subject was created, but its details didn’t load. Refresh the page to check your subjects.");
   onCreated({ id: subjectId, name: String(raw?.name ?? trimmedName), subjectFolderId: selectedFolder || null, flashcardCount: Number(raw?.flashcardCount ?? 0), topicCount: 0 });
   notifyAchievementActivity(); if (Array.isArray(data?.newlyUnlockedBadges) && data.newlyUnlockedBadges.length) notifyStateChanged(); router.refresh(); onClose();
  } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn’t create the subject. Check your connection and try again."); }
  finally { setSaving(false); }
 }
 return <Modal presentation="editorial" open onClose={onClose} action="create" title="Create Subject" description="Give your subject a name to keep your topics and flashcards organized." busy={saving} footer={<><button type="button" onClick={onClose} disabled={saving} className={modalCancelClass}>Cancel</button><button type="submit" form="create-subject-form" disabled={saving} aria-busy={saving} className={modalPrimaryClass}><ModalButtonContent loading={saving} label="Create Subject" loadingLabel="Creating Subject…" /></button></>}>
  <form id="create-subject-form" onSubmit={handleSubmit} className="space-y-3">
   <label htmlFor="subject-name" className="block text-[13px] font-semibold text-foreground">Subject Name <span className="text-error">*</span></label>
   <input id="subject-name" required maxLength={100} value={name} onChange={event => { setName(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "create-subject-error" : undefined} placeholder="e.g. Data Structures and Algorithms" className="min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary-hover/15"/>
   <label htmlFor="subject-folder-select" className="block text-[13px] font-semibold text-foreground">Subject Folder (Optional)</label>
   <select id="subject-folder-select" value={selectedFolder} onChange={event => setSelectedFolder(event.target.value)} className="min-h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary-hover/10"><option value="">No folder</option>{subjectFolders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select>
   {error && <p id="create-subject-error" role="alert" className="text-sm text-error-text">{error}</p>}
  </form>
 </Modal>;
}
