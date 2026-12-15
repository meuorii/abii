import {
  ENUM_MAX_ITEMS,
  ENUM_MIN_ITEMS,
  MAX_ENUM_ANSWER_LENGTH,
  MAX_ENUM_ITEM_LENGTH,
  MAX_QUIZ_ANSWER_LENGTH,
} from "@/lib/quiz/config";

/** Shared by the browser clipboard prompt and the server provider prompt. */
export const generationPolicy = [
  "Read the entire source and cover its meaningful sections. Determine card count from distinct learning objectives when no total is requested. Avoid imposed type ratios, trivia and fragmentation. Preserve source language and terminology.",
  "Make questions clear and independently understandable within the requested topic.",
  "Give concise, specific and independently gradable answers. When writing new cards, avoid giving away the answer in the question, ambiguous wording, redundant cards and reversed duplicates.",
  `Keep Standard answers at or below ${MAX_QUIZ_ANSWER_LENGTH} characters.`,
  "Use Enumeration for meaningful, complete source-supported sets. State the exact expected answer count. Avoid unrelated, invented or arbitrarily omitted items.",
  `Supply ${ENUM_MIN_ITEMS}–${ENUM_MAX_ITEMS} unique, independently gradable items, at most ${MAX_ENUM_ITEM_LENGTH} characters each and ${MAX_ENUM_ANSWER_LENGTH} characters total when joined with one newline between items. Leave numbering, bullets, commas, semicolons, tabs and line breaks out of individual items.`,
] as const;

export type GenerationPreferences = { hints: boolean; explanations: boolean; exam?: boolean };
export const activeRecallPolicy = "Use question-first, answer-second active recall. For definitions and terminology, put the description in the question and ask for the term. Cover facts, functions, processes, classifications, comparisons, formulas and applications. Use automatic choices and complete Enumeration where appropriate.";

export const examPolicy = "For Exam-Style Practice, favor applied reasoning, scenarios, problems, interpretation, completion or error detection suited to the observed subject and format. Use direct recall only where warranted. Avoid generic definitions as the default. Use one correct choice and three plausible distinct distractors without giveaways. Include MC for custom choices, ID only if independently gradable and TF only if unambiguous. Keep choice-dependent records MC only.";

export const reviewerPolicy = "First distinguish lessons, assessments, keys, worked solutions and figures. Unless the learner explicitly requests style-reference-only use, preserve every valid in-scope original before writing new questions. Keep original sequence, wording, instructions, scenarios, names, numbers, spelling, punctuation, capitalization, intentional errors and choice order. Join printed wraps only. Check keys. Flag unresolved or shuffle-incompatible items without repairing or guessing. Internally analyze stems, instructions, length, context, reasoning, skill, difficulty, choices, distractors and terminology. Match these patterns in new applications that fill gaps. Avoid superficial variants and official claims. Without a reviewer, follow the subject and exam context. Omit analysis.";

export function constructionPolicy(exam?: boolean) {
  return exam ? examPolicy + " " + reviewerPolicy : activeRecallPolicy;
}

export const defaultSupport = { hints: true, explanations: true };
export function supportPolicy({ hints, explanations } : GenerationPreferences = defaultSupport) {
  return [
    hints ? "Hint: Give one short, useful cue about context or reasoning. Ordinary words from the question and choices are fine. Keep the answer, choice, letter, final judgment and solution out of the cue." : "Leave Hint empty.",
    explanations ? "Explanation: Before-answer concept guidance. In one or two simple sentences teach a rule, principle or method the learner can apply independently. Useful inference is welcome. Do not name the correct answer, corrected sentence, final calculation or choice." : "Leave Explanation empty.",
    "Use the original language and evidence permitted by the selected coverage. When enabled, provide meaningful support wherever possible. Leave it empty only if useful, safe content is unavailable. Never use placeholders. Maximum 1000 characters per optional field.",
  ].join(" ");
}
