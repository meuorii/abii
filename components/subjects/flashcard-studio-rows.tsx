"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { parseEnumeration } from "@/lib/quiz/normalize";

type StudioCard = { id: string; question: string; answer: string; flashcardType: "standard" | "items"; reviewed?: boolean; topicName?: string | null };

export function FlashcardStudioRows<T extends StudioCard>({ cards, onView, onEdit, onDelete, reviewHref }: {
  cards: T[];
  onView: (card: T) => void;
  onEdit: (card: T) => void;
  onDelete: (card: T) => void;
  reviewHref?: (card: T) => string;
}) {
  return <div data-testid="flashcard-studio-list" className="overflow-hidden rounded-2xl border border-border bg-surface">
    <div className="hidden grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)_minmax(120px,.7fr)_minmax(170px,auto)] gap-4 border-b border-border bg-background px-4 py-3 text-xs font-semibold text-muted sm:grid"><span>Question</span><span>Answer</span><span>Type &amp; Status</span><span className="text-right">Actions</span></div>
    <ul>{cards.map((card, index) => {
      const answers = card.flashcardType === "items" ? parseEnumeration(card.answer) : [];
      const visibleAnswers = answers.slice(0, 3);
      return <li key={card.id} className={`grid min-w-0 gap-3 p-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)_minmax(120px,.7fr)_minmax(170px,auto)] sm:items-start sm:gap-4 sm:px-4 sm:py-4 ${index ? "border-t border-border" : ""}`}>
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:hidden">Question</p><p className="whitespace-pre-wrap break-words text-sm font-medium leading-5 text-foreground">{card.question}</p></div>
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:hidden">Answer</p>{card.flashcardType === "items" ? <><ol className="list-decimal space-y-0.5 break-words pl-5 text-sm leading-5 text-muted">{visibleAnswers.map((answer, answerIndex) => <li key={`${answerIndex}-${answer}`}>{answer}</li>)}</ol>{answers.length > 3 && <p className="mt-1 text-xs text-muted">+{answers.length - 3} more</p>}</> : <p className="whitespace-pre-wrap break-words text-sm leading-5 text-muted">{card.answer}</p>}</div>
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:hidden">Type &amp; Status</p><p className="break-words text-xs font-medium text-foreground">{card.flashcardType === "items" ? "Enumeration" : "Standard"}</p><p className="mt-1 text-xs text-muted">{card.reviewed ? "Reviewed" : "Not reviewed yet"}</p>{card.topicName && <p className="mt-1 break-words text-xs text-muted">{card.topicName}</p>}</div>
        <div className="flex items-center justify-end gap-1"><button type="button" aria-label={`View ${card.question}`} onClick={() => onView(card)} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Eye aria-hidden="true" className="size-4"/></button><button type="button" aria-label={`Edit ${card.question}`} onClick={() => onEdit(card)} className="grid size-10 place-items-center rounded-lg text-primary hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Pencil aria-hidden="true" className="size-4"/></button><button type="button" aria-label={`Delete ${card.question}`} onClick={() => onDelete(card)} className="grid size-10 place-items-center rounded-lg text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Trash2 aria-hidden="true" className="size-4"/></button>{reviewHref && <Link href={reviewHref(card)} className="inline-flex min-h-9 items-center rounded-full border border-border bg-background px-3 text-xs font-semibold text-primary">Review</Link>}</div>
      </li>;
    })}</ul>
  </div>;
}
