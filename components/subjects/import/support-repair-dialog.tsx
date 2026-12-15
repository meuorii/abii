"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { applySupportRepairs, supportRepairPrompt } from "@/lib/smart-import/support-repair";
import type { DraftCard } from "@/lib/smart-import/contract";
import { controlClass } from "../workspace-layout";
import { errorClass } from "./layout";

export function SupportRepairDialog({ cards, apply, close }: {
  cards: DraftCard[];
  apply: (cards: DraftCard[]) => Promise<void>;
  close: () => void;
}) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [copyFailed, setCopyFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(supportRepairPrompt(cards));
      toast({ kind: "success", title: "Repair prompt copied" });
    } catch {
      setCopyFailed(true);
      toast({ kind: "error", title: "Clipboard unavailable", message: "Select and copy the repair prompt manually." });
    }
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await apply(applySupportRepairs(text, cards));
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not apply the corrections. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <Modal open presentation="editorial" action="update" title="Repair learning support"
    description="Copy the prompt to an AI assistant of your choice, then paste its JSON reply here."
    busy={busy} onClose={close} footer={<>
      <button type="button" className={modalCancelClass} onClick={close} disabled={busy}>Cancel</button>
      <Button onClick={confirm} disabled={busy || !text.trim()}>{busy ? "Checking…" : "Apply Corrections"}</Button>
    </>}>
    <div className="space-y-4">
      <Button variant="outline" onClick={copy} disabled={busy}>Copy Repair Prompt</Button>
      {copyFailed && <textarea aria-label="Repair prompt for manual copy" readOnly value={supportRepairPrompt(cards)}
        onFocus={event => event.currentTarget.select()} className={controlClass + " min-h-32 w-full"} />}
      <label className="block text-sm font-semibold">JSON corrections
        <textarea value={text} disabled={busy} onChange={event => { setText(event.target.value); setError(""); }}
          aria-invalid={Boolean(error)} aria-describedby={error ? "support-repair-error" : undefined}
          className={controlClass + " mt-2 block min-h-36 w-full resize-y"} />
      </label>
      {error && <p id="support-repair-error" role="alert" className={errorClass}>{error}</p>}
    </div>
  </Modal>;
}
