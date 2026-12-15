"use client";

import { useRef, useState, type FormEvent } from "react";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { ENUM_MAX_ITEMS, ENUM_MIN_ITEMS, MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { ExplanationTiming } from "../explanation-timing";
import { FlashcardChoicesFields } from "../flashcard-choices-fields";
import type { ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { validateDraft } from "@/lib/subjects/flashcard-draft";
import type { DraftCard } from "@/lib/smart-import/contract";
import { controlClass } from "../workspace-layout";
import { errorClass } from "./layout";

export function DraftSource({ card }: { card: DraftCard }) {
  if (!card.source && !card.excerpt) return null;
  return <div className="space-y-2 border-t border-border pt-4 text-sm leading-6 [overflow-wrap:anywhere]">
    {card.source && <p className="font-semibold">Source · {card.source}</p>}
    {card.excerpt && <blockquote className="whitespace-pre-wrap text-muted">{card.excerpt}</blockquote>}
  </div>;
}

export function EditDraft({ card, paste, topicId, close, apply, supportOnly }: {
  card: DraftCard; paste?: boolean; topicId: string; close: () => void;
  apply: (next: DraftCard) => Promise<void>;
  supportOnly?: boolean;
}) {
  const [question, setQuestion] = useState(card.question);
  const [hint, setHint] = useState(card.hint ?? "");
  const [choices, setChoices] = useState<ChoiceConfig>({ choiceMode: card.choiceMode,
    customDistractors: card.customDistractors, supportedReviewTypes: card.supportedReviewTypes });
  const [choicesChanged, setChoicesChanged] = useState(false);
  const [explanation, setExplanation] = useState(card.explanation ?? "");
  const [explanationMode, setExplanationMode] = useState(card.explanationMode);
  const [answer, setAnswer] = useState(card.answer);
  const [error, setError] = useState<{ field?: string; message: string } | undefined>(card.supportIssue && { field: card.supportIssue.field, message: card.supportIssue.error });
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [type, setType] = useState(card.flashcardType);
  const items = type === "items";
  const dirty = explanationMode !== card.explanationMode || choicesChanged || type !== card.flashcardType || question !== card.question || answer !== card.answer || hint !== (card.hint ?? "") || explanation !== (card.explanation ?? "");
  const cancel = () => dirty ? setDiscard(true) : close();

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (supportOnly) {
      setBusy(true);
      try {
        await apply({ ...card, hint, explanation, explanationMode });
        close();
      } catch (cause) {
        setError({ message: cause instanceof Error ? cause.message : "Could not check your changes. Try again." });
        setBusy(false);
      }
      return;
    }
    const result = validateDraft({ ...choices, question, answer, items: answer.trim().split(/\r?\n/), type, hint, explanation, explanationMode, topicId }, [topicId]);
    if ("error" in result) {
      const field = result.field === "items" ? "answer" : result.field;
      setError({ field, message: result.error });
      form.current?.querySelector<HTMLElement>(field === "choices" ? '[data-editor-field="choices"]' : `[name="${field}"]`)?.focus();
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await apply({ ...card, choiceMode: result.payload.choiceMode ?? "automatic", customDistractors: result.payload.customDistractors, supportedReviewTypes: result.payload.supportedReviewTypes, flashcardType: result.payload.flashcardType, question: result.payload.question, answer: result.payload.answer, hint: result.payload.hint, explanation: result.payload.explanation, explanationMode: result.payload.explanationMode });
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

  return <Modal key="edit" presentation="editorial" open action="update" size="lg" title={supportOnly ? "Fix learning support" : "Edit flashcard"}
    description="Changes apply to this draft only." busy={busy} onClose={cancel} footer={<>
      <button type="button" disabled={busy} className={modalCancelClass} onClick={cancel}>Cancel</button>
      <button type="submit" form="edit-import" disabled={busy} className={modalPrimaryClass}>
        <ModalButtonContent label="Apply Changes" loadingLabel="Checking…" loading={busy} />
      </button>
    </>}>
    <form ref={form} id="edit-import" onSubmit={save} noValidate className="space-y-4">
      {supportOnly && <p className="rounded-xl bg-background p-3 text-sm font-medium [overflow-wrap:anywhere]">{card.question}</p>}
      {!supportOnly && <>
      {paste && <label className="block text-sm font-semibold">Flashcard type
        <select name="flashcardType" disabled={busy} value={type} className={`${controlClass} mt-2 block w-full font-normal`}
          onChange={event => { setType(event.target.value === "items" ? "items" : "standard"); setError(undefined); }}>
          <option value="standard">Standard</option>
          <option value="items">Enumeration</option>
        </select>
      </label>}
      <label className="block text-sm font-semibold">Question or term
        <textarea name="question" value={question} disabled={busy} required
          onChange={event => { setQuestion(event.target.value); setError(undefined); }}
          aria-invalid={error?.field === "question"} aria-describedby={error?.field === "question" ? "edit-error" : undefined}
          className={`${controlClass} mt-2 block min-h-24 w-full resize-y py-3 font-normal`} />
      </label>
      <label className="block text-sm font-semibold">{items ? "Answers, one item per line" : "Answer or definition"}
        <textarea name="answer" value={answer} disabled={busy} required
          onChange={event => { setAnswer(event.target.value); setError(undefined); }}
          aria-invalid={error?.field === "answer"} aria-describedby={error?.field === "answer" ? "edit-error" : items ? "enum-help" : undefined}
          className={`${controlClass} mt-2 block min-h-32 w-full resize-y py-3 font-normal`} />
      </label>
      {items && <p id="enum-help" className="text-sm text-muted">Enter {ENUM_MIN_ITEMS}–{ENUM_MAX_ITEMS} unique answers on separate lines without commas or semicolons.</p>}
      {!items && answer.trim().length > MAX_QUIZ_ANSWER_LENGTH && <p role="status" className="text-sm text-warning-text">
        Keep the answer within {MAX_QUIZ_ANSWER_LENGTH} characters to use it in short-answer quiz modes.
      </p>}
      {type === "standard" && <FlashcardChoicesFields value={choices} change={patch => {
        setChoices(current => ({ ...current, ...patch }));
        setChoicesChanged(true);
        setError(undefined);
      }} question={question} answer={answer} />}
      </>}
      {(["hint", "explanation"] as const).map(field => <label key={field} className="block text-sm font-semibold">
        {field === "hint" ? "Hint" : "Explanation"} · Optional
        <span className="mt-1 block font-normal text-muted">{field === "hint" ? "Give a short clue without the answer." : "Explain the concept or method. Keep the answer out of pre-answer guidance."}</span>
        <textarea name={field} value={field === "hint" ? hint : explanation} disabled={busy}
          aria-invalid={error?.field === field} aria-describedby={error?.field === field ? "edit-error" : undefined}
          onChange={event => { (field === "hint" ? setHint : setExplanation)(event.target.value); setError(undefined); }}
          className={`${controlClass} mt-2 block min-h-24 w-full resize-y field-sizing-content py-3 font-normal`} />
        <span className="block text-right text-xs font-normal text-muted">{(field === "hint" ? hint : explanation).length}/1000</span>
      </label>)}
      {explanation.trim() && <ExplanationTiming value={explanationMode} change={setExplanationMode} disabled={busy} />}
      {error && <p id="edit-error" role="alert" className={errorClass}>{error.message}</p>}
      <DraftSource card={card} />
    </form>
  </Modal>;
}
