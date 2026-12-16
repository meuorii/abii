import type { ClientSession } from "mongoose";
import "server-only";
import { checkCardSupport, validateChoices, type ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { normalizeText } from "@/lib/quiz/normalize";
import { isFlashcardType } from "@/lib/quiz/types";
import { SUPPORT_LIMIT } from "@/lib/subjects/learning-support";
import { validateDraft } from "@/lib/subjects/flashcard-draft";
import { Flashcard } from "@/models/Flashcard";
import type { JobKey } from "@/models/SmartImport";
import type { DraftCard } from "./contract";
import { ImportError } from "./errors";
import { fingerprint, type TextCard } from "./fingerprint";

export function validate(card: TextCard & ChoiceConfig & Pick<DraftCard, "hint" | "explanation" | "explanationMode">) {
  const result = validateDraft({
    choiceMode: card.choiceMode, customDistractors: card.customDistractors, supportedReviewTypes: card.supportedReviewTypes,
    type: card.flashcardType, question: card.question, answer: card.answer,
    items: card.answer.split(/\r?\n/), hint: card.hint ?? "", explanation: card.explanation, explanationMode: card.explanationMode, topicId: "locked",
  }, ["locked"]);
  if ("error" in result) throw new ImportError(result.error);
  const { topicId: _topic, hint, explanation, ...fields } = result.payload;
  void _topic;
  return { ...fields, ...(hint && { hint }), ...(explanation && { explanation }) };
}

/** Only a server-issued paste review allows changing the card type. */
export function submitted(original: DraftCard[], input: unknown, paste = false, allowUnchangedSupportIssue = false): DraftCard[] {
  if (!Array.isArray(input) || !input.length || input.length > original.length) {
    throw new ImportError("Choose eligible flashcards from this import.");
  }
  const byId = new Map(original.map(card => [card.id, card]));
  return input.map(row => {
    const card = byId.get(row?.id);
    if (!card || typeof row.question !== "string" || typeof row.answer !== "string" ||
        row.question.length > 2000 || row.answer.length > 5000) {
      throw new ImportError("A selected card is invalid or repeated.");
    }
    byId.delete(card.id);
    const flashcardType = paste ? row.flashcardType : card.flashcardType;
    if (!isFlashcardType(flashcardType)) throw new ImportError("Choose Standard or Enumeration for this flashcard.");
    const hint = "hint" in row ? row.hint ?? "" : card.hint;
    const explanation = "explanation" in row ? row.explanation ?? "" : card.explanation;
    if ([hint, explanation].some(value => value !== undefined && typeof value !== "string")) throw new ImportError("Invalid learning support.");
    const replace = "choiceMode" in row || "customDistractors" in row || "supportedReviewTypes" in row;
    const { config, error } = validateChoices(replace ? row : card, { question: row.question.trim(), answer: row.answer.trim(), flashcardType });
    if (error !== undefined) throw new ImportError(error);
    const explanationMode = "explanationMode" in row ? row.explanationMode : card.explanationMode;
    if (explanationMode !== undefined && explanationMode !== "guided" && explanationMode !== "after-answer") throw new ImportError("Choose when the explanation is shown.");
    const text = validate({ question: row.question, answer: row.answer, flashcardType, ...config });
    const support = { hint, explanation, explanationMode };
    if ([hint, explanation].some(value => value && value.trim().length > SUPPORT_LIMIT)) throw new ImportError("Hint and Explanation must be 1,000 characters or fewer.");
    const unverifiedSupport = card.unverifiedSupport?.filter(field => support[field]?.trim() === card[field]?.trim());
    const { safe, issue } = checkCardSupport(support, text);
    if (allowUnchangedSupportIssue && card.supportIssue && text.question === card.question && text.answer === card.answer &&
        text.flashcardType === card.flashcardType && JSON.stringify(config) === JSON.stringify(validateChoices(card, card).config) &&
        hint === card.hint && explanation === card.explanation && explanationMode === card.explanationMode) return card;
    const field = unverifiedSupport?.[0];
    const supportIssue = issue ?? (field ? { field, error: "Revise or clear this text. Its source evidence could not be verified.", grounding: true as const } : undefined);
    if (supportIssue && !allowUnchangedSupportIssue) throw new ImportError(supportIssue.error);
    return { ...card, hint: "", explanation: "", explanationMode: undefined, choiceMode: undefined, customDistractors: undefined,
      supportedReviewTypes: undefined, ...text, ...(supportIssue ? support : safe), supportIssue, unverifiedSupport };
  });
}

/** Only keys that could match one of the <=100 drafts need to be retained. */
export class DuplicateIndex {
  private wanted = new Set<string>();
  private exact = new Set<string>();
  private similar = new Set<string>();

  constructor(cards: DraftCard[]) {
    for (const card of cards) this.wanted.add(normalizeText(card.question));
  }
  add(card: TextCard) {
    const key = normalizeText(card.question);
    if (!this.wanted.has(key)) return;
    this.similar.add(key);
    this.exact.add(fingerprint(card));
  }
  classify(cards: DraftCard[]) {
    return cards.map((card): DraftCard => {
      const duplicate = this.exact.has(fingerprint(card)) ? "exact"
        : this.similar.has(normalizeText(card.question)) ? "potential" : null;
      this.add(card);
      return { ...card, duplicate };
    });
  }
}

export function scope({ userId, subjectId, topicId }: JobKey) {
  return { userId, subjectId, topicId };
}

export async function checkDuplicates(key: JobKey, cards: DraftCard[], session?: ClientSession) {
  if (!cards.length) return [];
  const index = new DuplicateIndex(cards);
  const query = Flashcard.find(scope(key)).select("question answer flashcardType").maxTimeMS(8000);
  if (session) query.session(session);
  const cursor = query.lean().cursor({ batchSize: 200 });
  for await (const row of cursor) index.add(row);
  return index.classify(cards);
}
