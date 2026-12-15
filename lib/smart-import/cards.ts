import "server-only";
import { checkSupport } from "@/lib/subjects/learning-support";
import { defaultSupport } from "./generation-policy";
import { Types, type ClientSession } from "mongoose";
import { MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { normalizeText } from "@/lib/quiz/normalize";
import { isFlashcardType } from "@/lib/quiz/types";
import { validateDraft } from "@/lib/subjects/flashcard-draft";
import { Flashcard } from "@/models/Flashcard";
import type { JobKey } from "@/models/SmartImport";
import type { DraftCard } from "./contract";
import { ImportError } from "./errors";
import { fingerprint, type TextCard } from "./fingerprint";
import type { Passage } from "./prepare";
import { invalidResponse } from "./provider";

export function validate(card: TextCard & Pick<DraftCard, "hint" | "explanation">) {
  const result = validateDraft({
    type: card.flashcardType, question: card.question, answer: card.answer,
    items: card.answer.split(/\r?\n/), hint: card.hint ?? "", explanation: card.explanation, topicId: "locked",
  }, ["locked"]);
  if ("error" in result) throw new ImportError(result.error);
  const { question, answer, hint, explanation } = result.payload;
  return { flashcardType: card.flashcardType, question, answer, ...(hint && { hint }), ...(explanation && { explanation }) };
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
    if (allowUnchangedSupportIssue && card.supportIssue && row.question === card.question && row.answer === card.answer &&
        flashcardType === card.flashcardType && hint === card.hint && explanation === card.explanation) return card;
    const { supportIssue: previousIssue, ...original } = card;
    void previousIssue;
    return { ...original, hint: "", explanation: "", ...validate({ question: row.question, answer: row.answer, flashcardType, hint, explanation }) };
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

export function candidates(content: string, passages: Passage[], remaining: number, preferences = defaultSupport) {
  let parsed;
  try { parsed = JSON.parse(content); } catch { throw invalidResponse(); }
  if (!Array.isArray(parsed?.cards) || Object.keys(parsed).length !== 1 || parsed.cards.length > 200) throw invalidResponse();
  const cards: DraftCard[] = [];
  for (const row of parsed.cards) {
    if (cards.length === remaining) break;
    if (!row || Object.keys(row).some(key => !["answers", "excerpt", "question", "ref", "hint", "explanation"].includes(key)) ||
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
      const text = validate({ question, answer: answers.join("\n"), flashcardType });
      const grounded = (value: unknown) => typeof value === "string" && !instruction.test(value) && hasAnchor(value, passage.text) ? value : "";
      const { safe } = checkSupport({
        hint: preferences.hints ? grounded(row.hint) : "",
        explanation: preferences.explanations ? grounded(row.explanation) : "",
      }, text);
      cards.push({ ...text, ...safe, id: new Types.ObjectId().toHexString(), source: passage.source, excerpt, duplicate: null });
    } catch (error) { if (!(error instanceof ImportError)) throw error; }
  }
  return { cards, count: parsed.cards.length };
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
