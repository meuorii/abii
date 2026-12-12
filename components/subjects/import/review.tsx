"use client";

import { useRef, useState } from "react";
import { FileText } from "lucide-react";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { useToast } from "@/components/ui/toast-provider";
import type { DraftCard, Review, SaveResult } from "@/lib/smart-import/contract";
import { FLASHCARDS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { parseEnumeration } from "@/lib/quiz/normalize";
import { EditDraft } from "./edit";
import { failure, ImportFailure, selectedAfterCheck, submitCards } from "./client";
import { actions, checkClass, errorClass, heading, readingColumn, surface, warningClass } from "./layout";

export function ReviewList({ url, topicId, review, leave, saving, complete }: {
  url: string; topicId: string; review: Review; leave: () => void;
  saving: (state: "idle" | "pending" | "retry") => void; complete: (result: SaveResult) => void;
}) {
  const [cards, setCards] = useState(review.cards);
  const [selected, setSelected] = useState(() => selectedAfterCheck(review.cards));
  const [edit, setEdit] = useState<DraftCard | null>(null);
  const [remove, setRemove] = useState<DraftCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [error, setError] = useState("");
  const savingNow = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const eligible = cards.filter(card => card.duplicate !== "exact");
  const possible = cards.filter(card => card.duplicate === "potential").length;
  const chosen = eligible.filter(card => selected.has(card.id));
  const all = eligible.length > 0 && chosen.length === eligible.length;
  const locked = busy || frozen;
  const focusList = () => requestAnimationFrame(() => {
    toolbar.current?.focus({ preventScroll: true });
    toolbar.current?.scrollIntoView({ block: "start" });
  });

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  async function revise(next: DraftCard[]) {
    setError("");
    try {
      const checked = next.length ? await submitCards(url, "check", next) : [];
      setSelected(selectedAfterCheck(checked, { cards, selected }));
      setCards(checked);
    } catch (cause) {
      const message = failure(cause);
      toast({ kind: "error", title: "Could not update draft", message });
      throw new Error(message);
    }
  }

  async function removeCard() {
    if (!remove || busy) return;
    setBusy(true);
    try {
      await revise(cards.filter(card => card.id !== remove.id));
      setRemove(null);
      focusList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally { setBusy(false); }
  }

  async function save() {
    if (!chosen.length || savingNow.current) return;
    savingNow.current = true;
    setBusy(true);
    saving("pending");
    setSignIn(false);
    setError("");
    try {
      const result = await submitCards(url, "save", chosen);
      if (result.failed) {
        throw new ImportFailure(`${result.saved} saved, ${result.skipped} skipped and ${result.failed} still pending. Retry to finish saving this selection.`);
      }
      complete(result);
    } catch (cause) {
      // An interrupted save may already have committed. Only retry the same selection.
      const uncertain = frozen || !(cause instanceof ImportFailure && [400, 401, 403, 404, 410, 413, 429].includes(cause.status));
      setSignIn(cause instanceof ImportFailure && cause.status === 401);
      setFrozen(uncertain);
      saving(uncertain ? "retry" : "idle");
      const message = failure(cause);
      setError(message);
      toast({ kind: "error", title: "Save incomplete", message });
    } finally {
      savingNow.current = false;
      setBusy(false);
    }
  }

  return <div className={readingColumn}>
    <StaggerItem className={`${surface} space-y-3`} revealOnFocus>
      <div className="flex items-start gap-3">
        <FileText aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 className={heading}>{review.filename}</h2>
          <p className="mt-1 text-sm leading-6 text-muted">{review.generated} generated · {eligible.length} eligible
            {review.duplicates > 0 && ` · ${review.duplicates} exact matches excluded`}
            {review.skipped > 0 && ` · ${review.skipped} skipped`}
            {cards.length < review.cards.length && ` · ${review.cards.length - cards.length} removed`}
          </p>
        </div>
      </div>
      <p className="text-sm leading-6 text-muted">Check each answer before saving. AI can make mistakes. Your changes stay in this tab until you leave or refresh. The draft expires {new Date(review.expiresAt).toLocaleString()}.</p>
      {review.warnings.length > 0 && <div className={warningClass}>
        <p className="font-semibold">Partial coverage</p>
        <ul>{review.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
      </div>}
      {possible > 0 && <p className={warningClass}>{possible} possible {possible === 1 ? "duplicate" : "duplicates"}. Check these before selecting. Select all includes possible matches.</p>}
    </StaggerItem>
    <div ref={toolbar} tabIndex={-1} role="group" aria-label="Flashcard selection"
      className="flex min-w-0 scroll-mt-4 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-primary-active">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
        <input type="checkbox" className={checkClass} disabled={locked || !eligible.length} checked={all}
          ref={input => { if (input) input.indeterminate = !all && chosen.length > 0; }}
          onChange={() => setSelected(new Set(all ? [] : eligible.map(card => card.id)))} />
        Select all eligible
      </label>
      <span role="status" className="text-muted">{chosen.length} of {eligible.length} selected</span>
    </div>
    {!cards.length && <p role="status" className={surface}>All drafts removed. Go back to import another document.</p>}
    <PaginatedCollection items={cards} pageSize={FLASHCARDS_PAGE_SIZE} itemLabel="flashcards" navigationLabel="Draft pages"
      className="space-y-4" editorial onPageNavigate={focusList}>
      {visible => <ol className="space-y-4">
        {visible.map((card, index) => {
          const number = String(review.cards.findIndex(item => item.id === card.id) + 1).padStart(2, "0");
          return <StaggerItem as="li" key={card.id} index={Math.min(2, index)} className={`${surface} space-y-5`} revealOnFocus preserveShownOnReconfigure>
            <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-border pb-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                <input type="checkbox" checked={selected.has(card.id)} disabled={locked || card.duplicate === "exact"} className={checkClass}
                  onChange={() => toggle(card.id)} />Card {number}
              </label>
              <div className="flex flex-wrap">
                <Button disabled={locked} variant="ghost" className="min-w-11 px-2!" aria-label={`Edit card ${number}`}
                  onClick={() => setEdit(card)}>Edit</Button>
                <Button disabled={locked} variant="ghost" className="min-w-11 px-2!" aria-label={`Remove card ${number}`}
                  onClick={() => { setError(""); setRemove(card); }}>Remove</Button>
              </div>
            </div>
            {card.duplicate && <p role="status" className={warningClass}>{card.duplicate === "exact" ?
              "Exact duplicate. Edit this card to make it distinct or leave it excluded." : "Possible duplicate. Review this card before saving."}</p>}
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Question</p>
              <h3 className="whitespace-pre-wrap text-base font-semibold leading-relaxed sm:text-lg">{card.question}</h3>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Answer</p>
              {card.flashcardType === "items" ? <ol className="list-decimal space-y-1 pl-5 leading-relaxed">
                {parseEnumeration(card.answer).map((answer, i) => <li key={i}>{answer}</li>)}
              </ol> : <p className="whitespace-pre-wrap leading-relaxed">{card.answer}</p>}
            </div>
            <p className="text-sm leading-6 text-muted">Source · {card.source}</p>
          </StaggerItem>;
        })}
      </ol>}
    </PaginatedCollection>
    {error && !remove && <div role="alert" className={errorClass}>
      <p>{error}</p>
      {signIn && <a href="/login" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">Sign in again in a new tab</a>}
      {frozen && <p>Keep this tab open. Your selection is locked so you can retry safely.</p>}
    </div>}
    <div className={actions}>
      <Button disabled={busy || !chosen.length} onClick={save}>
        <ModalButtonContent loading={busy && !remove} label={frozen ? "Retry save" : `Save ${chosen.length} Flashcards`} loadingLabel="Saving…" />
      </Button>
      <Button variant="outline" disabled={busy} onClick={leave}>Back to import</Button>
    </div>
    {edit && <EditDraft card={edit} topicId={topicId} close={() => setEdit(null)}
      apply={next => revise(cards.map(card => card.id === next.id ? next : card))} />}
    {remove && <Modal open presentation="editorial" action="delete" alert title="Remove flashcard?"
      busy={busy} onClose={() => { setError(""); setRemove(null); }} footer={<>
        <button type="button" disabled={busy} className={modalCancelClass} onClick={() => { setError(""); setRemove(null); }}>Keep card</button>
        <button type="button" disabled={busy} className={modalDangerClass} onClick={removeCard}>
          <ModalButtonContent loading={busy} label="Remove" loadingLabel="Removing…" />
        </button>
      </>}>
      <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{remove.question}</p>
      {error && <p role="alert" className={errorClass}>{error}</p>}
    </Modal>}
  </div>;
}
