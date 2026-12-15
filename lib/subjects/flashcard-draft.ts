
import { checkCardSupport, validateChoices, type ChoiceConfig } from "./flashcard-choices";
import { SUPPORT_LIMIT, type ExplanationMode } from "./learning-support";
import { ENUM_MAX_ITEMS, ENUM_MIN_ITEMS, MAX_ENUM_ANSWER_LENGTH, MAX_ENUM_ITEM_LENGTH } from "@/lib/quiz/config";
import { parseEnumeration } from "@/lib/quiz/normalize";
import type { FlashcardItem } from "./workspace";

export const QUESTION_LIMIT = 2000;
export const STANDARD_ANSWER_LIMIT = 5000;
export const HINT_LIMIT = SUPPORT_LIMIT;
export type Draft = ChoiceConfig & { type: FlashcardItem["flashcardType"]; question: string; answer: string; items: string[]; hint: string; explanation?: string; explanationMode?: ExplanationMode; topicId: string };
export type DraftField = "topic" | "question" | "answer" | "items" | "hint" | "explanation" | "choices";

export function createDraft(initial?: FlashcardItem, lockedTopic?: string): Draft {
  const items = initial?.flashcardType === "items" ? parseEnumeration(initial.answer) : [];
  return {
    type: initial?.flashcardType ?? "standard",
    question: initial?.question ?? "",
    answer: initial?.flashcardType === "standard" ? initial.answer : "",
    items: items.length >= ENUM_MIN_ITEMS ? items : [...items, ...Array<string>(ENUM_MIN_ITEMS - items.length).fill("")],
    explanation: initial?.explanation ?? "",
    explanationMode: initial ? initial.explanationMode : "guided",
    hint: initial?.hint ?? "",
    ...(initial?.choiceMode && { choiceMode: initial.choiceMode }),
    ...(initial?.customDistractors && { customDistractors: initial.customDistractors }),
    ...(initial?.supportedReviewTypes && { supportedReviewTypes: initial.supportedReviewTypes }),
    topicId: lockedTopic ?? initial?.topicId ?? "",
  };
}

export function validateDraft(draft: Draft, validTopics: readonly string[], initial?: FlashcardItem) {
  const failure = (field: DraftField, error: string) => ({ field, error } as const);
  if (!validTopics.includes(draft.topicId)) return failure("topic", "Choose a topic for this flashcard.");
  const question = draft.question.trim();
  if (!question || question.length > QUESTION_LIMIT) return failure("question", `Enter a question with up to ${QUESTION_LIMIT} characters.`);
  const hint = draft.hint.trim();
  if (hint.length > HINT_LIMIT) return failure("hint", `Use up to ${HINT_LIMIT} characters for the hint.`);
  let answer = draft.answer.trim();
  if (draft.type === "items") {
    const items = draft.items.map(item => item.trim());
    answer = items.join("\n");
    if (items.some(item => !item || item.length > MAX_ENUM_ITEM_LENGTH || /[,;\r\n]/.test(item))) {
      return failure("items", `Use one answer per line, up to ${MAX_ENUM_ITEM_LENGTH} characters each, without commas or semicolons.`);
    }
    if (items.length < ENUM_MIN_ITEMS || items.length > ENUM_MAX_ITEMS || answer.length > MAX_ENUM_ANSWER_LENGTH ||
      parseEnumeration(answer).length !== items.length) {
      return failure("items", `Enter ${ENUM_MIN_ITEMS} to ${ENUM_MAX_ITEMS} unique answers with up to ${MAX_ENUM_ANSWER_LENGTH} characters total.`);
    }
    // Keep legacy separators and bullet formatting intact when the learner leaves these items unchanged.
    if (initial?.flashcardType === "items" && parseEnumeration(initial.answer).join("\n") === answer) answer = initial.answer;
  } else if (!answer || answer.length > STANDARD_ANSWER_LIMIT) {
    return failure("answer", `Enter an answer with up to ${STANDARD_ANSWER_LIMIT} characters.`);
  }
  const explanation = draft.explanation?.trim() ?? "";
  const content = { question, answer, flashcardType: draft.type };
  const custom = draft.type === "standard" && draft.choiceMode === "custom";
  const { config, error } = validateChoices({
    choiceMode: custom ? "custom" : undefined,
    customDistractors: custom ? draft.customDistractors : undefined,
    supportedReviewTypes: draft.type === "standard" ? draft.supportedReviewTypes : undefined,
  }, content);
  if (error !== undefined) return failure("choices", error);
  const { safe, issue } = checkCardSupport({ hint, explanation, explanationMode: draft.explanationMode }, content);
  if (issue) return failure(issue.field, issue.error);
  return { payload: { topicId: draft.topicId, flashcardType: draft.type, question, answer, hint, explanation, ...(safe.explanationMode && { explanationMode: safe.explanationMode }), ...config } } as const;
}
