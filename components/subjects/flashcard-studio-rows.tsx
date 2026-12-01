"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { parseEnumeration } from "@/lib/quiz/normalize";

type StudioCard = { id: string; question: string; answer: string; flashcardType: "standard" | "items"; topicName?: string | null };

export function FlashcardStudioRows<T extends StudioCard>({ cards, onView, onEdit, onDelete, reviewHref, showTopicName = false }: {
  cards: T[];
  onView: (card: T) => void;
  onEdit: (card: T) => void;
  onDelete: (card: T) => void;
  reviewHref?: (card: T) => string;
  showTopicName?: boolean;
}) {
  return <div data-testid="flashcard-studio-list" className="min-w-0">
    <ul className="space-y-3">
      {cards.map(card => {
        const answers = card.flashcardType === "items" ? parseEnumeration(card.answer) : [];
        const visibleAnswers = answers.slice(0, 3);
        return <li key={card.id} data-studio-card className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p data-card-type className="min-w-0 break-words text-xs font-medium text-muted">{card.flashcardType === "items" ? "Enumeration" : "Standard"}</p>
            <div className="flex shrink-0 items-center justify-end gap-1">
              <button type="button" aria-label={`View ${card.question}`} onClick={() => onView(card)} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Eye aria-hidden="true" className="size-4"/></button>
              <button type="button" aria-label={`Edit ${card.question}`} onClick={() => onEdit(card)} className="grid size-10 place-items-center rounded-lg text-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Pencil aria-hidden="true" className="size-4"/></button>
              <button type="button" aria-label={`Delete ${card.question}`} onClick={() => onDelete(card)} className="grid size-10 place-items-center rounded-lg text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Trash2 aria-hidden="true" className="size-4"/></button>
              {reviewHref && <Link href={reviewHref(card)} className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Review</Link>}
            </div>
          </div>
          <p data-card-question className="mt-3 min-w-0 whitespace-pre-wrap break-words text-sm font-semibold leading-5 text-foreground">{card.question}</p>
          <div data-answer-panel className="mt-3 min-w-0 rounded-lg bg-secondary-surface px-3 py-3">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
              <span data-answer-label className="shrink-0 text-[10px] font-semibold tracking-wide text-muted">ANSWER</span>
              {card.flashcardType === "items" ? <>
                <ol data-enumeration-answer aria-label="Enumeration answer preview" className="flex min-w-0 flex-wrap list-none gap-x-4 gap-y-1 p-0 text-sm leading-5">
                  {visibleAnswers.map((answer, index) => <li key={`${index}-${answer}`} className="inline-flex min-w-0 max-w-full items-baseline gap-1 break-words">
                    <span data-enumeration-number className="shrink-0 font-medium text-foreground">{index + 1}.</span>
                    <span data-enumeration-text className="min-w-0 whitespace-pre-wrap break-words text-primary">{answer}</span>
                  </li>)}
                </ol>
                {answers.length > 3 && <span data-enumeration-overflow className="shrink-0 text-xs text-muted">+{answers.length - 3} more</span>}
              </> : <p data-answer-text className="min-w-0 whitespace-pre-wrap break-words text-sm leading-5 text-primary">{card.answer}</p>}
            </div>
          </div>
          {showTopicName && card.topicName && <p data-card-topic className="mt-2 break-words text-xs text-muted">{card.topicName}</p>}
        </li>;
      })}
    </ul>
  </div>;
}
