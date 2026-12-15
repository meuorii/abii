import { parseEnumeration } from "@/lib/quiz/normalize";

export function FlashcardDetailsContent({ card, topicName }: { card: { flashcardType: "standard" | "items"; question: string; answer: string; hint?: string | null; explanation?: string | null }; topicName?: string | null }) {
  return <div className="space-y-5 text-sm leading-6">
    <div className="grid grid-cols-2 gap-4 border-b border-border pb-5"><div><p className="text-xs font-semibold text-muted">Flashcard type</p><p className="mt-1 text-foreground">{card.flashcardType === "items" ? "Enumeration" : "Standard"}</p></div>{topicName && <div><p className="text-xs font-semibold text-muted">Topic</p><p className="mt-1 break-words text-foreground">{topicName}</p></div>}</div>
    <div><p className="text-xs font-semibold text-muted">Question</p><p className="mt-2 whitespace-pre-wrap break-words text-foreground">{card.question}</p></div>
    <div className="rounded-xl bg-secondary-surface p-4 sm:p-5"><p className="text-xs font-semibold text-muted">{card.flashcardType === "items" ? "Enumeration answers" : "Answer"}</p>{card.flashcardType === "items" ? <ol className="mt-2 list-decimal space-y-3 pl-5 marker:text-muted">{parseEnumeration(card.answer).map((item, index) => <li key={index} className="break-words text-primary">{item}</li>)}</ol> : <p className="mt-2 whitespace-pre-wrap break-words text-primary">{card.answer}</p>}</div>
    {card.hint?.trim() && <div><p className="text-xs font-semibold text-muted">Hint</p><p className="mt-1 whitespace-pre-wrap break-words text-muted">{card.hint}</p></div>}
    {card.explanation?.trim() && <div><p className="text-xs font-semibold text-muted">Explanation</p><p className="mt-2 whitespace-pre-wrap leading-7 text-muted [overflow-wrap:anywhere]">{card.explanation}</p></div>}
  </div>;
}
