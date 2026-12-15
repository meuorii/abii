import { MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { normalizeText } from "@/lib/quiz/normalize";
import { checkSupport } from "./learning-support";

export const REVIEW_TYPES = ["multiple-choice", "identification", "true-false"] as const;
export type ReviewType = typeof REVIEW_TYPES[number];
export type ChoiceConfig = {
  choiceMode?: "automatic" | "custom";
  customDistractors?: string[];
  supportedReviewTypes?: ReviewType[];
};
type ChoiceInput = { choiceMode?: unknown; customDistractors?: unknown; supportedReviewTypes?: unknown };
type Content = { question: string; answer: string; flashcardType: string };

export const CHOICE_LIMIT = 500;

export function choiceTextKey(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export function positionDependent(value: string) {
  return /\b(?:all|none|both|neither)\s+of\s+(?:the\s+)?(?:above|below|following|these)\b|\b(?:options?|choices?|answers?)\s+[A-D]\s+(?:and|or|only)\b|^[A-D]\s*(?:(?:and|or|&)\s*[A-D]|only)$/iu.test(value.trim());
}

export function compatibleStandalone(question: string, answer: string) {
  const dependent = /\b(?:following|below|above|among (?:these|the choices)|(?:these|those) (?:options|choices|statements|sentences)|(?:options?|choices?|answers?|letters?)\s+[A-D]\b|(?:select|choose|pick)\b|all that apply|(?:correct|incorrect) (?:option|choice))\b/iu;
  return answer.trim().length > 0 && answer.length <= MAX_QUIZ_ANSWER_LENGTH &&
    question.trim().split(/\s+/u).length >= 3 &&
    (/[?？]\s*$/u.test(question) || /^(?:name|identify|give|state|explain|complete|calculate|define|list)\b/iu.test(question.trim())) &&
    !dependent.test(question);
}

export function validateChoices(input: ChoiceInput, content: Content): { config: ChoiceConfig; error?: never } | { error: string; config?: never } {
  const { choiceMode, customDistractors, supportedReviewTypes } = input;
  const custom = choiceMode === "custom";
  if (choiceMode !== undefined && choiceMode !== "automatic" && !custom) return { error: "Choose Automatic Choices or Custom Choices." };
  if (custom && content.flashcardType !== "standard") return { error: "Custom Choices are available only for Standard flashcards." };
  if (!custom && customDistractors !== undefined && (!Array.isArray(customDistractors) || customDistractors.length > 0)) {
    return { error: "Switch to Custom Choices to save distractors." };
  }
  if (supportedReviewTypes !== undefined && (!Array.isArray(supportedReviewTypes) || !supportedReviewTypes.length ||
      supportedReviewTypes.some(type => !REVIEW_TYPES.includes(type)) || new Set(supportedReviewTypes).size !== supportedReviewTypes.length)) {
    return { error: "Choose distinct review formats from Multiple Choice, Identification and True or False." };
  }
  const requested = supportedReviewTypes as ReviewType[] | undefined;
  const types = requested ? REVIEW_TYPES.filter(type => requested.includes(type)) : undefined;
  if (types && content.flashcardType !== "standard") return { error: "Keep the existing review formats for Enumeration flashcards." };

  let distractors: string[] | undefined;
  if (custom) {
    if (!Array.isArray(customDistractors) || customDistractors.length !== 3 || customDistractors.some(value => typeof value !== "string")) {
      return { error: "Enter exactly three incorrect distractors." };
    }
    distractors = customDistractors.map(value => value.trim());
    const options = [content.answer, ...distractors];
    if (options.some(value => !value.trim() || value.length > CHOICE_LIMIT || /[\p{Cc}\p{Cs}]/u.test(value))) {
      return { error: "Each choice needs one nonempty line of up to 500 characters." };
    }
    if (new Set(options.map(choiceTextKey)).size !== 4) return { error: "Each choice must be distinct from the correct answer and the other distractors." };
    if (options.some(positionDependent) || /\b(?:[Oo]ption|[Cc]hoice|[Aa]nswer|[Ll]etter)\s+[A-D]\b/u.test(content.question)) {
      return { error: "Remove answer-letter and position references so choices can be shuffled." };
    }
    if (types && !types.includes("multiple-choice")) return { error: "Custom Choices must support Multiple Choice." };
  }
  if (types?.some(type => type !== "multiple-choice") && !compatibleStandalone(content.question, content.answer)) {
    return { error: "This question needs its choices or is unsuitable as a standalone prompt. Use Multiple Choice or revise it." };
  }
  if (types?.includes("true-false") && distractors?.some(option => normalizeText(option) === normalizeText(content.answer))) {
    return { error: "True or False requires distractors that differ from the answer beyond capitalization." };
  }
  return { config: custom ? {
    choiceMode: "custom", customDistractors: distractors, supportedReviewTypes: types ?? ["multiple-choice"],
  } : types ? { supportedReviewTypes: types } : {} };
}

export function checkCardSupport(input: { hint?: unknown; explanation?: unknown; explanationMode?: unknown }, content: Content) {
  return checkSupport(input, content);
}