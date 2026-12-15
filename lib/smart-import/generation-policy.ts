import {
  ENUM_MAX_ITEMS,
  ENUM_MIN_ITEMS,
  MAX_ENUM_ANSWER_LENGTH,
  MAX_ENUM_ITEM_LENGTH,
  MAX_QUIZ_ANSWER_LENGTH,
} from "@/lib/quiz/config";

/** Shared by the browser clipboard prompt and the server provider prompt. */
export const generationPolicy = [
  "Read the entire supplied study material and cover every meaningful section. Determine the number of cards from distinct learning objectives in the source. Stop when they are covered. Avoid predetermined quantities, artificial type ratios, trivial details and unnecessary fragmentation. Preserve the source language and terminology.",
  "Use question-first, answer-second active recall. For definitions and terminology, put the description in the question and ask for the term.",
  "Ask direct questions about facts, functions, processes, locations, classifications, relationships, comparisons, formulas and supported applications. Name the subject or context so each question stands on its own.",
  "Give concise, specific and independently gradable answers. Avoid giving away the answer in the question, ambiguous wording, redundant cards and reversed duplicates.",
  `Keep Standard answers at or below ${MAX_QUIZ_ANSWER_LENGTH} characters.`,
  "Use Enumeration for meaningful source-supported sets such as components, categories, classifications, stages, characteristics and requirements. State the exact expected answer count in the question. Keep each set complete and coherent, without unrelated, invented or arbitrarily omitted items. Let the source determine the mix of card types.",
  `Supply ${ENUM_MIN_ITEMS}–${ENUM_MAX_ITEMS} unique, independently gradable items, at most ${MAX_ENUM_ITEM_LENGTH} characters each and ${MAX_ENUM_ANSWER_LENGTH} characters total when joined with one newline between items. Leave numbering, bullets, commas, semicolons, tabs and line breaks out of individual items.`,
] as const;

export const defaultSupport = { hints: true, explanations: true };
export function supportPolicy({ hints, explanations } = defaultSupport) {
  return [
    hints ? "Write one short, specific recall clue using a relevant association, characteristic, relationship or analogy. Avoid generic reminders such as “Recall the terminology” or “Think about the concept”." : "Leave Hint empty.",
    explanations ? "Teach relevant background or relationships in one to three short beginner-friendly sentences. Use supported examples where helpful. Avoid jargon, filler and repeating the question." : "Leave Explanation empty.",
    "Use only source-supported material in the original language. Keep support safe before answering, including both fields together. Never give the decisive fact, synonyms, acronym expansion, list items, solution, numeric result, truth judgment or elimination clues. Omit unsupported or unsafe content by leaving the field empty. Avoid placeholders. Maximum 1000 characters per optional field.",
  ].join(" ");
}
