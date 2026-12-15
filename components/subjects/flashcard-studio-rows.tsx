"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import { parseEnumeration } from "@/lib/quiz/normalize";
import { MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { checkboxClassName } from "@/components/ui/checkbox";

type StudioCard = {
  id: string;
  question: string;
  answer: string;
  flashcardType: "standard" | "items";
  topicName?: string | null;
  duplicate?: "exact" | "potential" | null;
};

type StudioRowsProps<T extends StudioCard> = {
  cards: T[];
  onView: (card: T) => void;
  onEdit: (card: T) => void;
} & (
  | { draft?: never; onDelete: (card: T) => void; showTopicName?: boolean }
  | { draft: { selected: ReadonlySet<string>; toggle: (id: string) => void; locked: boolean; canSelect?: (card: T) => boolean; onRemove: (card: T) => void };
      onDelete?: never; showTopicName?: never }
);

export function FlashcardStudioRows<T extends StudioCard>({ cards, onView, onEdit, onDelete, showTopicName = false, draft }: StudioRowsProps<T>) {
  return <div data-testid="flashcard-studio-list" className="min-w-0">
    <ul className="min-w-0 space-y-4">
      {cards.map((card, index) => {
        const answers = card.flashcardType === "items" ? parseEnumeration(card.answer) : [];
        const typeLabel = card.flashcardType === "items" ? "Enumeration" : "Standard";
        const duplicate = draft && card.duplicate;
        const longAnswer = draft && card.flashcardType === "standard" && card.answer.length > MAX_QUIZ_ANSWER_LENGTH;
        return <StaggerItem as="li" key={card.id} index={index} revealOnFocus preserveShownOnReconfigure data-studio-card className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
          <div data-card-header className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            {draft ? <label data-card-type className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 [overflow-wrap:anywhere] text-xs font-medium leading-[18px] text-muted">
              <input type="checkbox" className={`${checkboxClassName} size-4 shrink-0`}
                checked={duplicate !== "exact" && draft.selected.has(card.id)} disabled={draft.locked || duplicate === "exact" || draft.canSelect?.(card) === false}
                aria-label={`Select ${typeLabel} flashcard: ${card.question}`} aria-describedby={duplicate ? `duplicate-${card.id}` : undefined}
                onChange={() => draft.toggle(card.id)} />
              {typeLabel}
            </label> : <p data-card-type className="min-w-0 [overflow-wrap:anywhere] text-xs font-medium leading-[18px] text-muted">{typeLabel}</p>}
            <div data-card-actions className="flex max-w-full flex-wrap items-center justify-end gap-1">
              <button type="button" aria-label={`View ${card.question}`} onClick={() => onView(card)} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Eye aria-hidden="true" className="size-[18px]"/></button>
              <button type="button" aria-label={`Edit ${card.question}`} disabled={draft?.locked} onClick={() => onEdit(card)} className="grid size-11 place-items-center rounded-lg text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50"><Pencil aria-hidden="true" className="size-[18px]"/></button>
              <button type="button" aria-label={`${draft ? "Remove" : "Delete"} ${card.question}`} disabled={draft?.locked}
                onClick={() => draft ? draft.onRemove(card) : onDelete(card)}
                className="grid size-11 place-items-center rounded-lg text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50"><Trash2 aria-hidden="true" className="size-[18px]"/></button>
            </div>
          </div>
          {showTopicName && <p data-card-topic className="mt-5 min-w-0 [overflow-wrap:anywhere] text-xs leading-[18px] text-muted">{card.topicName ?? "Unassigned"}</p>}
          <p data-card-question className={`${showTopicName ? "mt-2" : "mt-5"} min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px] font-semibold leading-6 text-foreground`}>{card.question}</p>
          <div data-answer-panel className="mt-5 min-w-0 rounded-lg bg-secondary-surface p-4">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
              <span data-answer-label className="shrink-0 text-[10px] font-semibold tracking-wide text-muted">ANSWER</span>
              {card.flashcardType === "items" ? <>
                <ol data-enumeration-answer aria-label="Enumeration answer preview" className="flex min-w-0 flex-wrap list-none gap-x-4 gap-y-2 p-0 text-sm leading-[22px]">
                  {answers.slice(0, 3).map((answer, index) => <li key={`${index}-${answer}`} className="inline-flex min-w-0 max-w-full items-baseline gap-1 [overflow-wrap:anywhere]"><span data-enumeration-number className="shrink-0 font-medium text-foreground">{index + 1}.</span><span data-enumeration-text className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-primary">{answer}</span></li>)}
                </ol>
                {answers.length > 3 && <span data-enumeration-overflow className="shrink-0 text-xs text-muted">+{answers.length - 3} more</span>}
              </> : <p data-answer-text className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-[22px] text-primary">{card.answer}</p>}
            </div>
          </div>
          {duplicate && <p id={`duplicate-${card.id}`} role="status" className="mt-3 text-sm leading-5 text-warning-text">
            {duplicate === "exact" ? "Exact duplicate. Edit this draft to make it distinct or leave it excluded." : "Possible duplicate. Check the answer before saving."}
          </p>}
          {longAnswer && duplicate !== "exact" && <p className="mt-3 text-sm leading-5 text-warning-text">
            This card can be saved. Shorten the answer to {MAX_QUIZ_ANSWER_LENGTH} characters or fewer to use it in quizzes.
          </p>}
        </StaggerItem>;
      })}
    </ul>
  </div>;
}
