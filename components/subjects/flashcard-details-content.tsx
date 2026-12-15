import { QUIZ_TYPE_LABELS } from "@/lib/quiz/types";
import type { ExplanationMode } from "@/lib/subjects/learning-support";
import type { ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { parseEnumeration } from "@/lib/quiz/normalize";

export function FlashcardDetailsContent({ card, topicName }: { card: ChoiceConfig & { flashcardType: "standard" | "items"; question: string; answer: string; hint?: string | null; explanation?: string | null; explanationMode?: ExplanationMode | null }; topicName?: string | null }) {
  return <div className="space-y-5 text-sm leading-6">
    <div className="grid grid-cols-2 gap-4 border-b border-border pb-5"><div><p className="text-xs font-semibold text-muted">Flashcard type</p><p className="mt-1 text-foreground">{card.flashcardType === "items" ? "Enumeration" : "Standard"}</p></div>{topicName && <div><p className="text-xs font-semibold text-muted">Topic</p><p className="mt-1 break-words text-foreground">{topicName}</p></div>}</div>
    <div><p className="text-xs font-semibold text-muted">Question</p><p className="mt-2 whitespace-pre-wrap break-words text-foreground">{card.question}</p></div>
    <div className="rounded-xl bg-secondary-surface p-4 sm:p-5"><p className="text-xs font-semibold text-muted">{card.flashcardType === "items" ? "Enumeration answers" : "Answer"}</p>{card.flashcardType === "items" ? <ol className="mt-2 list-decimal space-y-3 pl-5 marker:text-muted">{parseEnumeration(card.answer).map((item, index) => <li key={index} className="break-words text-primary">{item}</li>)}</ol> : <p className="mt-2 whitespace-pre-wrap break-words text-primary">{card.answer}</p>}</div>
    {card.choiceMode === "custom" && <div className="space-y-2 text-sm">
      <p className="text-xs font-semibold text-muted">Review choices</p>
      <ul className="space-y-1">
        <li className="rounded-lg bg-success-bg px-3 py-2 text-success-text [overflow-wrap:anywhere]"><strong>Correct answer</strong> · {card.answer}</li>
        {card.customDistractors?.map((choice, index) => <li key={index} className="rounded-lg bg-background px-3 py-2 [overflow-wrap:anywhere]">{choice}</li>)}
      </ul>
      <p className="text-muted">{(card.supportedReviewTypes ?? ["multiple-choice" as const]).map(type => QUIZ_TYPE_LABELS[type]).join(" · ")}</p>
    </div>}
    {card.choiceMode !== "custom" && card.supportedReviewTypes && <p className="text-sm text-muted">
      <strong>Review formats</strong> · {card.supportedReviewTypes.map(type => QUIZ_TYPE_LABELS[type]).join(" · ")}
    </p>}
    {card.hint?.trim() && <div><p className="text-xs font-semibold text-muted">Hint</p><p className="mt-1 whitespace-pre-wrap break-words text-muted">{card.hint}</p></div>}
    {card.explanation?.trim() && <div><p className="text-xs font-semibold text-muted">Explanation · {card.explanationMode === "guided" ? "Before answering" : "After grading"}</p><p className="mt-2 whitespace-pre-wrap leading-7 text-muted [overflow-wrap:anywhere]">{card.explanation}</p></div>}
  </div>;
}
