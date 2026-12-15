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
    hints ? "Write one short, specific mental cue. Use a familiar association, simple analogy or concrete clue. Vary openings and skip generic prompts like ‘Consider the terminology’ or ‘Recall the classification’." : "Leave Hint empty.",
    explanations ? [
      "Write like a friendly tutor speaking to a beginner. Aim for a Grade 6–8 reading level where practical. Use one or two short sentences, roughly 15–35 words when sufficient. Clarity matters more than length.",
      "Explain one idea at a time with everyday words and active, natural sentences. Keep necessary technical terms. Use concrete relationships, practical situations or familiar analogies supported by the source. Avoid jargon, abstract filler and restating the question.",
      "Style examples only. Use your own wording for the source: ‘Longer paths mean more steps to find a value. This can make searching slower.’ ‘Adding or removing values can make a tree uneven.’",
    ].join(" ") : "Leave Explanation empty.",
    "Use only source-supported material in the original language. Keep support safe before answering, including both fields together. Never give the correct answer, decisive tested fact, obvious synonyms, acronym expansion, list items, solution, numeric result, truth judgment or elimination clues. Omit unsupported or unsafe content by leaving the field empty. Avoid placeholders. Maximum 1000 characters per optional field.",
  ].join(" ");
}
