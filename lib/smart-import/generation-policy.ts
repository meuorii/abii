import {
  ENUM_MAX_ITEMS,
  ENUM_MIN_ITEMS,
  MAX_ENUM_ANSWER_LENGTH,
  MAX_ENUM_ITEM_LENGTH,
  MAX_QUIZ_ANSWER_LENGTH,
} from "@/lib/quiz/config";

/** Shared by the browser clipboard prompt and the server provider prompt. */
export const generationPolicy = [
  "Cover meaningful concepts across the available source. Preserve its language and terminology, and omit invented or unsupported information.",
  "Use question-first, answer-second active recall. For definitions and terminology, put the description in the question and ask for the term.",
  "Ask direct questions about facts, functions, processes, locations, classifications, relationships, comparisons and formulas. Name the subject or context so each question stands on its own.",
  "Give concise, specific and independently gradable answers. Avoid giving away the answer in the question, ambiguous wording, redundant cards and reversed duplicates.",
  `Keep Standard answers at or below ${MAX_QUIZ_ANSWER_LENGTH} characters.`,
  "Use Enumeration for meaningful source-supported sets such as components, categories, classifications, stages, characteristics and requirements. State the exact expected answer count in the question. Keep each set complete and coherent, without unrelated, invented or arbitrarily omitted items. Let the source determine the mix of card types.",
  `Supply ${ENUM_MIN_ITEMS}–${ENUM_MAX_ITEMS} unique, independently gradable items, at most ${MAX_ENUM_ITEM_LENGTH} characters each and ${MAX_ENUM_ANSWER_LENGTH} characters total when joined with one newline between items. Leave numbering, bullets, commas, semicolons, tabs and line breaks out of individual items.`,
] as const;
