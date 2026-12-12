"use client";

import { useRef, useState, type FormEvent } from "react";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { MAX_ENUM_ANSWER_LENGTH, MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { QUESTION_LIMIT, STANDARD_ANSWER_LIMIT, validateDraft } from "@/lib/subjects/flashcard-draft";
import type { DraftCard } from "@/lib/smart-import/contract";
import { controlClass } from "../workspace-layout";
import { errorClass } from "./layout";

export function EditDraft({ card, topicId, close, apply }: {
  card: DraftCard; topicId: string; close: () => void;
  apply: (next: DraftCard) => Promise<void>;
}) {
  const [question, setQuestion] = useState(card.question);
  const [answer, setAnswer] = useState(card.answer);
  const [error, setError] = useState<{ field?: string; message: string }>();
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const items = card.flashcardType === "items";
  const dirty = question !== card.question || answer !== card.answer;
  const cancel = () => dirty ? setDiscard(true) : close();

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const result = validateDraft({ question, answer, items: answer.trim().split(/\r?\n/), type: card.flashcardType, hint: "", topicId }, [topicId]);
    if ("error" in result) {
      const field = result.field === "question" ? "question" : "answer";
      setError({ field, message: result.error });
      form.current?.querySelector<HTMLTextAreaElement>(`[name="${field}"]`)?.focus();
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await apply({ ...card, question: result.payload.question, answer: result.payload.answer });
      close();
    } catch (cause) {
      setError({ message: cause instanceof Error ? cause.message : "Could not check your changes. Try again." });
      setBusy(false);
    }
  }

  if (discard) return <Modal key="discard" presentation="editorial" open action="confirmation" alert title="Discard changes?"
    onClose={() => setDiscard(false)} footer={<>
      <button type="button" className={modalCancelClass} onClick={() => setDiscard(false)}>Keep editing</button>
      <button type="button" className={modalDangerClass} onClick={close}>Discard changes</button>
    </>}>
    <p className="text-sm text-muted">This card will return to its last applied version.</p>
  </Modal>;

  return <Modal key="edit" presentation="editorial" open action="update" size="lg" title="Edit flashcard"
    description="Changes apply to this draft only." busy={busy} onClose={cancel} footer={<>
      <button type="button" disabled={busy} className={modalCancelClass} onClick={cancel}>Cancel</button>
      <button type="submit" form="edit-import" disabled={busy} className={modalPrimaryClass}>
        <ModalButtonContent label="Save Changes" loadingLabel="Checking…" loading={busy} />
      </button>
    </>}>
    <form ref={form} id="edit-import" onSubmit={save} noValidate className="space-y-4">
      <label className="block text-sm font-semibold">Question or term
        <textarea name="question" value={question} maxLength={QUESTION_LIMIT} disabled={busy} required
          onChange={event => { setQuestion(event.target.value); setError(undefined); }}
          aria-invalid={error?.field === "question"} aria-describedby={error?.field === "question" ? "edit-error" : undefined}
          className={`${controlClass} mt-2 block min-h-24 w-full resize-y py-3 font-normal`} />
      </label>
      <label className="block text-sm font-semibold">{items ? "Answers, one item per line" : "Answer or definition"}
        <textarea name="answer" value={answer} maxLength={items ? MAX_ENUM_ANSWER_LENGTH : STANDARD_ANSWER_LIMIT} disabled={busy} required
          onChange={event => { setAnswer(event.target.value); setError(undefined); }}
          aria-invalid={error?.field === "answer"} aria-describedby={error?.field === "answer" ? "edit-error" : undefined}
          className={`${controlClass} mt-2 block min-h-32 w-full resize-y py-3 font-normal`} />
      </label>
      {!items && answer.trim().length > MAX_QUIZ_ANSWER_LENGTH && <p role="status" className="text-sm text-warning-text">
        Keep the answer within {MAX_QUIZ_ANSWER_LENGTH} characters to use it in short-answer quiz modes.
      </p>}
      {error && <p id="edit-error" role="alert" className={errorClass}>{error.message}</p>}
      <div className="space-y-2 border-t border-border pt-4 text-sm leading-6 [overflow-wrap:anywhere]">
        <p className="font-semibold">Source · {card.source}</p>
        {card.excerpt && <blockquote className="whitespace-pre-wrap text-muted">{card.excerpt}</blockquote>}
      </div>
    </form>
  </Modal>;
}
