import "server-only";
import { checkCardSupport, validateChoices, type ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { defaultSupport, type GenerationPreferences } from "./generation-policy";
import { Types, type ClientSession } from "mongoose";
import { MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { normalizeText } from "@/lib/quiz/normalize";
import { isFlashcardType } from "@/lib/quiz/types";
import { SUPPORT_LIMIT } from "@/lib/subjects/learning-support";
import { validateDraft } from "@/lib/subjects/flashcard-draft";
import { Flashcard } from "@/models/Flashcard";
import type { JobKey } from "@/models/SmartImport";
import type { DraftCard } from "./contract";
import { ImportError } from "./errors";
import { fingerprint, type TextCard } from "./fingerprint";
import type { Passage } from "./prepare";
import { invalidResponse } from "./provider";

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

function phrase(text: string, part: string) {
  const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "u").test(text);
}

const instruction = /ignore (?:all |the )?(?:above|previous|prior)|system prompt|developer message|reveal (?:your|the) (?:instructions|prompt)|https?:\/\//i;

// A verbatim answer on its own does not connect an unrelated question to a source.
// Require at least one topic word or number shared with the quoted evidence.
function hasAnchor(question: string, excerpt: string) {
  const generic = /^(?:who|when|which|what|how|where|why|the|are|was|and|did|can|that|this|these|those|define|name|list|does|describe|explain|term|meaning|called|according|from|text|document)$/;
  const words = normalizeText(question).match(/[\p{L}\p{N}]+/gu) ?? [];
  const evidence = normalizeText(excerpt);
  return words.some(word => !generic.test(word) && (word.length > 2 || /\d/.test(word)) && evidence.includes(word));
}

export function candidates(content: string, passages: Passage[], remaining: number, preferences: GenerationPreferences = defaultSupport) {
  let parsed;
  try { parsed = JSON.parse(content); } catch { throw invalidResponse(); }
  if (!Array.isArray(parsed?.cards) || Object.keys(parsed).length !== 1 || parsed.cards.length > 200) throw invalidResponse();
  const cards: DraftCard[] = [];
  let invalidChoices = 0;
  for (const row of parsed.cards) {
    if (cards.length === remaining) break;
    if (!row || Object.keys(row).some(key => !["answers", "excerpt", "question", "ref", "hint", "explanation", ...(preferences.exam ? ["customDistractors", "supportedReviewTypes"] : [])].includes(key)) ||
        typeof row.question !== "string" || typeof row.excerpt !== "string" ||
        !Array.isArray(row.answers) || !row.answers.length || row.answers.length > 10) continue;
    const passage = passages.find(item => item.ref === row.ref);
    const excerpt = row.excerpt.replace(/\s+/gu, " ").trim();
    const question = row.question.trim();
    if (!passage || excerpt.length < 5 || excerpt.length > 900 || question.length < 3 || question.length > 2000 ||
        !passage.text.replace(/\s+/gu, " ").includes(excerpt) || instruction.test(question + " " + excerpt) ||
        !hasAnchor(question, excerpt) ||
        /^(?:what|who) (?:is|are) (?:this|that|it|they)\??$/i.test(question)) continue;
    if (!row.answers.every((item: unknown) => typeof item === "string" && item.trim() &&
        item.length <= MAX_QUIZ_ANSWER_LENGTH && phrase(excerpt, item.trim()))) continue;
    const answers: string[] = row.answers.map((item: string) => item.trim());
    if (answers.some(answer => /[\r\n]/.test(answer)) || normalizeText(question) === normalizeText(answers.join(" "))) continue;
    const flashcardType = answers.length > 1 ? "items" : "standard";
    try {
      const hasDistractors = Array.isArray(row.customDistractors) && row.customDistractors.length > 0;
      if ((row.customDistractors !== undefined && (!Array.isArray(row.customDistractors) ||
          row.customDistractors.some((option: unknown) => typeof option !== "string" || instruction.test(option)))) ||
          (row.supportedReviewTypes !== undefined && !Array.isArray(row.supportedReviewTypes))) {
        invalidChoices++;
        continue;
      }
      const content: TextCard = { question, answer: answers.join("\n"), flashcardType };
      const { config, error } = validateChoices({
        choiceMode: hasDistractors ? "custom" : undefined, customDistractors: row.customDistractors,
        supportedReviewTypes: row.supportedReviewTypes?.length ? row.supportedReviewTypes : undefined,
      }, content);
      if (error !== undefined) {
        invalidChoices++;
        continue;
      }
      const text = validate({ ...content, ...config });
      const hint = preferences.hints && typeof row.hint === "string" ? row.hint.trim() : "";
      const explanation = preferences.explanations && typeof row.explanation === "string" ? row.explanation.trim() : "";
      if (hint.length > SUPPORT_LIMIT || explanation.length > SUPPORT_LIMIT) continue;
      const support = { hint: hint || undefined, explanation: explanation || undefined, explanationMode: "guided" as const };
      const unverifiedSupport = (["hint", "explanation"] as const).filter(field => {
        const value = support[field];
        return value && (instruction.test(value) || !hasAnchor(value, passage.text));
      });
      const { safe, issue } = checkCardSupport(support, text);
      const field = unverifiedSupport[0];
      const supportIssue = issue ?? (field ? { field, error: "Revise or clear this text. Its source evidence could not be verified.", grounding: true as const } : undefined);
      cards.push({ ...text, ...(supportIssue ? support : safe), ...(supportIssue && { supportIssue, unverifiedSupport }),
        id: new Types.ObjectId().toHexString(), source: passage.source, excerpt, duplicate: null });
    } catch (error) { if (!(error instanceof ImportError)) throw error; }
  }
  return { cards, count: parsed.cards.length, invalidChoices };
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
