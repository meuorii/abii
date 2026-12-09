import type { PublicQuestion, QuestionResult } from "./types";

/** Generated enumeration multiple-choice options store the original items separated by newlines. */
export function displayEnumerationOption(value: string): string {
  return value.split(/\r?\n/).join(", ");
}

export function questionReviewAnswers(question: PublicQuestion, result: QuestionResult) {
  const selectedOption = question.options?.[result.selectedIndex ?? -1];
  const enumerationChoice = question.type === "enumeration-multiple-choice";
  let submitted: string | string[];
  if (result.userAnswers?.length) {
    submitted = result.userAnswers.map(answer => answer || "No answer");
  } else if (result.userAnswer !== undefined) {
    submitted = result.userAnswer;
  } else if (selectedOption !== undefined) {
    submitted = enumerationChoice ? displayEnumerationOption(selectedOption) : selectedOption;
  } else if (result.selectedTruth !== undefined) {
    submitted = result.selectedTruth ? "True" : "False";
  } else {
    submitted = result.userAnswers ? "No answer" : "Answer not available";
  }

  const correct = result.correctItems?.length ? result.correctItems.join(", ")
    : enumerationChoice ? displayEnumerationOption(result.correctAnswer) : result.correctAnswer;
  const statement = question.type === "true-false" && result.correctItems?.length && question.statement
    ? displayEnumerationOption(question.statement) : question.statement;
  return { submitted, correct, statement };
}
