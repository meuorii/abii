"use client";

import { useEffect, useRef, useState } from "react";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { useToast } from "@/components/ui/toast-provider";
import type { DraftCard, Review, SaveResult } from "@/lib/smart-import/contract";
import { FLASHCARDS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { FlashcardDetailsContent } from "../flashcard-details-content";
import { FlashcardStudioRows } from "../flashcard-studio-rows";
import { SupportRepairDialog } from "./support-repair-dialog";
import { DraftSource, EditDraft } from "./edit";
import { failure, ImportFailure, selectedAfterCheck, submitCards } from "./client";
import { actions, checkClass, errorClass, heading, readingColumn, surface, warningClass } from "./layout";

export function ReviewList({ url, topicId, review, leave, saving, complete }: {
  url: string; topicId: string; review: Review; leave: () => void;
  saving: (state: "idle" | "pending" | "retry") => void; complete: (result: SaveResult) => void;
}) {
  const [cards, setCards] = useState(review.cards);
  const [selected, setSelected] = useState(() => selectedAfterCheck(review.cards));
  const [view, setView] = useState<DraftCard | null>(null);
  const [edit, setEdit] = useState<DraftCard | null>(null);
  const [supportEdit, setSupportEdit] = useState<DraftCard | null>(null);
  const [repairOpen, setRepairOpen] = useState(false);
  const [remove, setRemove] = useState<DraftCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [error, setError] = useState("");
  const savingNow = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const eligible = cards.filter(card => card.duplicate !== "exact" && !card.supportIssue);
  const repairs = cards.filter(card => card.duplicate !== "exact" && card.supportIssue);
  const possible = cards.some(card => card.duplicate === "potential");
  const chosen = eligible.filter(card => selected.has(card.id));
  const all = eligible.length > 0 && chosen.length === eligible.length;
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const remaining = Date.parse(review.expiresAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    const timeout = window.setTimeout(() => setExpired(true), Math.max(0, remaining));
    return () => window.clearTimeout(timeout);
  }, [review.expiresAt]);

  const locked = busy || frozen || expired;
  const removedAll = cards.length === 0 && review.cards.length > 0;
  const count = cards.length ? `${cards.length} ${cards.length === 1 ? "flashcard" : "flashcards"}` : "No eligible flashcards";
  const focusList = () => requestAnimationFrame(() => {
    toolbar.current?.focus({ preventScroll: true });
    toolbar.current?.scrollIntoView({ block: "start" });
  });

  function toggle(id: string) {
    if (!eligible.some(card => card.id === id)) return;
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
    if (!chosen.length || savingNow.current || (expired && !frozen)) return;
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
    <div ref={toolbar} tabIndex={-1} role="group" aria-label="Flashcard selection"
      className="min-w-0 scroll-mt-4 rounded-lg focus-visible:outline-2 focus-visible:outline-primary-active">
      <StaggerItem className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1" revealOnFocus>
        <div>
          <h2 className={heading}>Flashcards</h2>
          <p className="mt-1 text-sm text-muted">{count}</p>
          {cards.length > 0 && <p className="mt-1 text-sm text-muted">{eligible.length} ready · {repairs.length} need support review</p>}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className={checkClass} disabled={locked || !eligible.length} checked={all}
            aria-describedby={possible ? "possible-matches" : undefined}
            ref={input => { if (input) input.indeterminate = !all && chosen.length > 0; }}
            onChange={() => setSelected(new Set(all ? [] : eligible.map(card => card.id)))} />
          Select all
        </label>
        <span className="sr-only" role="status">{chosen.length} of {eligible.length} eligible flashcards selected</span>
      </StaggerItem>
      {Boolean(cards.length) && <p className="mt-2 text-sm leading-6 text-muted [overflow-wrap:anywhere]">
        {!review.paste && <>{review.filename} · Check AI answers against the source. </>}
        Changes stay in this tab until you refresh or leave. Draft expires <time dateTime={review.expiresAt}>{new Date(review.expiresAt).toLocaleString()}</time>.
      </p>}
    </div>
    {repairs.length > 0 && <div className={warningClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Learning support needs review</p>
        <Button variant="outline" onClick={() => setRepairOpen(true)} disabled={locked}>Repair with copied prompt</Button>
      </div>
      <ul className="space-y-4">
        {repairs.map(card => {
          const issue = card.supportIssue!;
          const label = issue.field === "hint" ? "Hint" : "Explanation";
          return <li key={card.id} className="min-w-0 border-t border-border pt-3 [overflow-wrap:anywhere]">
            <p className="font-semibold">{card.source || card.id} · {label}</p>
            <p>{issue.error}</p>
            <p className="whitespace-pre-wrap text-muted">{card[issue.field] || "Empty"}</p>
            <Button variant="outline" size="sm" onClick={() => setSupportEdit(card)} disabled={locked}>Edit {label}</Button>
          </li>;
        })}
      </ul>
    </div>}
    {(review.warnings.length > 0 || review.duplicates > 0 || review.skipped > 0 || possible) && <div className={warningClass}>
      {review.warnings.length > 0 && <p className="font-semibold">{review.paste ? "Check the pasted rows" : "Partial coverage"}</p>}
      {review.warnings.map((warning, index) => <p key={index}>{warning}</p>)}
      {review.skipped > 0 && <p>{review.skipped} {review.paste ? "pasted" : "generated"} {review.skipped === 1 ? "entry" : "entries"} skipped.</p>}
      {review.duplicates > 0 && <p>{review.duplicates} exact {review.duplicates === 1 ? "duplicate" : "duplicates"} excluded.</p>}
      {possible && <p id="possible-matches">Select all includes possible duplicates. Check those cards before saving.</p>}
    </div>}
    {!cards.length && <div role="status" className={surface}>
      <h3 className="font-semibold">{removedAll ? "All drafts removed" : review.duplicates ? "Already in your library" : "No usable flashcards"}</h3>
      <p className="mt-1 text-sm text-muted">{!removedAll && review.duplicates ? "All usable flashcards matched existing cards." :
        review.paste ? "Go back to check your pasted text." : "Go back to choose another document."}</p>
    </div>}
    {cards.length > 0 && <PaginatedCollection items={cards} pageSize={FLASHCARDS_PAGE_SIZE} itemLabel="flashcards" navigationLabel="Draft pages"
      className="space-y-4" onPageNavigate={focusList}>
      {visible => <FlashcardStudioRows cards={visible} onView={setView} onEdit={setEdit}
        draft={{ selected, toggle, locked, canSelect: card => !card.supportIssue, onRemove: card => { setError(""); setRemove(card); } }} />}
    </PaginatedCollection>}
    {expired && !frozen && <p role="alert" className={errorClass}>This draft expired. Go back and start a new import.</p>}
    {error && !remove && <div role="alert" className={errorClass}>
      <p>{error}</p>
      {signIn && <a href="/login" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">Sign in again in a new tab</a>}
      {frozen && <p>Keep this tab open. Your selection is locked so you can retry safely.</p>}
    </div>}
    {cards.length > 0 && !expired && !chosen.length && <p role="status" className="text-sm text-muted">
      {eligible.length ? "Select a flashcard to save." : "Edit an affected card before selecting it, or go back to review your paste."}
    </p>}
    <div className={actions}>
      {cards.length > 0 && <Button disabled={busy || !chosen.length || (expired && !frozen)} onClick={save}>
        <ModalButtonContent loading={busy && !remove} label={frozen ? "Retry Save" : `Save ${chosen.length} Flashcards`} loadingLabel="Saving…" />
      </Button>}
      <Button variant={cards.length ? "outline" : "primary"} disabled={busy || frozen} onClick={leave}>Back</Button>
    </div>
    {repairOpen && <SupportRepairDialog cards={cards} apply={revise} close={() => setRepairOpen(false)} />}
    {supportEdit && <EditDraft supportOnly card={supportEdit} topicId={topicId} close={() => setSupportEdit(null)}
      apply={next => revise(cards.map(card => card.id === next.id ? next : card))} />}
    {view && <Modal open presentation="editorial" action="view" title="Flashcard details" onClose={() => setView(null)}
      footer={<Button variant="outline" onClick={() => setView(null)}>Close</Button>}>
      <FlashcardDetailsContent card={view} />
      <DraftSource card={view} />
    </Modal>}
    {edit && <EditDraft card={edit} paste={review.paste} topicId={topicId} close={() => setEdit(null)}
      apply={next => revise(cards.map(card => card.id === next.id ? next : card))} />}
    {remove && <Modal open presentation="editorial" action="delete" alert title="Remove this draft?"
      description="This removes only the unsaved draft." busy={busy} onClose={() => { setError(""); setRemove(null); }} footer={<>
        <button type="button" disabled={busy} className={modalCancelClass} onClick={() => { setError(""); setRemove(null); }}>Keep card</button>
        <button type="button" disabled={busy} className={modalDangerClass} onClick={removeCard}>
          <ModalButtonContent loading={busy} label="Remove Draft" loadingLabel="Removing…" />
        </button>
      </>}>
      <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{remove.question}</p>
      {error && <p role="alert" className={errorClass}>{error}</p>}
    </Modal>}
  </div>;
}
