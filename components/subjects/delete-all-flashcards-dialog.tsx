"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { controlClass } from "./workspace-controls";

type Preview = { subjectName: string; topicName: string | null; count: number; expiresAt: number; confirmation: string };
const previewError = "Could not check the flashcard count. Try again.";
const expired = "The confirmation expired. Check the current count and type DELETE again.";
const uncertain = "Could not confirm the deletion. Refresh your flashcards before trying again.";

export function DeleteAllFlashcardsDialog({ subjectId, topicId, busy, setBusy, onClose, onDeleted }: {
  subjectId: string;
  topicId?: string;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onClose: () => void;
  onDeleted: (deleted: number) => void;
}) {
  const endpoint = `/api/subjects/${subjectId}/flashcards/bulk-delete${topicId ? `?topicId=${topicId}` : ""}`;
  const [preview, setPreview] = useState<Preview | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]) });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) return setError(data?.error || previewError);
        if (!Number.isSafeInteger(data?.count) || data.count < 0 || typeof data.subjectName !== "string" ||
          (topicId ? typeof data.topicName !== "string" : data.topicName !== null) ||
          !Number.isSafeInteger(data.expiresAt) || typeof data.confirmation !== "string" || !data.confirmation) {
          return setError(previewError);
        }
        const serverTime = Date.parse(response.headers.get("date") ?? "") || Date.now();
        if (data.expiresAt <= serverTime) return setError(expired);
        setPreview({ ...data, expiresAt: Date.now() + data.expiresAt - serverTime });
      } catch {
        if (!controller.signal.aborted) setError(previewError);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, endpoint, topicId]);

  useEffect(() => {
    if (!preview?.count) return;
    const timer = window.setTimeout(() => {
      if (submitting.current) return;
      setPreview(null);
      setTyped("");
      setError(expired);
    }, preview.expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [preview]);

  async function remove() {
    if (busy || submitting.current || !preview?.count || typed !== "DELETE") return;
    submitting.current = true;
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "DELETE", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({ confirm: typed, confirmation: preview.confirmation }),
      });
      const result = await response.json();
      if (response.ok && result?.deleted === preview.count) {
        onDeleted(result.deleted);
        return;
      }
      setError(result?.error || uncertain);
    } catch {
      setError(uncertain);
    } finally {
      submitting.current = false;
      setBusy(false);
      setTyped("");
      setPreview(null);
    }
  }

  return <Modal presentation="editorial" open action="delete" alert title="Delete All Flashcards?"
    description="This action cannot be undone." busy={busy} onClose={onClose}
    footer={<>
      <button type="button" className={modalCancelClass} disabled={busy} onClick={onClose}>Cancel</button>
      <button type="button" className={modalPrimaryClass} disabled={busy || !preview?.count || typed !== "DELETE"} onClick={remove}>
        <ModalButtonContent loading={busy} label="Delete All" loadingLabel="Deleting…" />
      </button>
    </>}>
    <div className="space-y-4 text-sm leading-6 text-foreground">
      {error ? <>
        <p role="alert" className="text-error-text">{error}</p>
        <Button variant="outline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Refresh count</Button>
      </> : !preview ? <p role="status">Checking the flashcard count…</p> : <>
        <p role="status" className="wrap-anywhere">
          {preview.count ? <>Permanently delete <strong>{preview.count} {preview.count === 1 ? "flashcard" : "flashcards"}</strong> from </> : "There are no flashcards in "}
          {topicId ? <>the topic <strong>{preview.topicName}</strong> in <strong>{preview.subjectName}</strong></> :
            <>the subject <strong>{preview.subjectName}</strong></>}{preview.count ? "?" : "."}
        </p>
        {preview.count > 0 && <>
          <p>{topicId ? "Only this topic’s flashcards will be deleted." : "This includes flashcards in every topic and all unassigned flashcards."} Your subject and topics will stay.</p>
          <p>Associated review records and active quizzes that use these flashcards will also be deleted. Completed quiz history will stay.</p>
          <label className="block">Type <strong>DELETE</strong> to confirm.
            <input value={typed} onChange={event => setTyped(event.target.value)} disabled={busy} required
              autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${controlClass} mt-1.5 w-full`} />
          </label>
        </>}
      </>}
    </div>
  </Modal>;
}
