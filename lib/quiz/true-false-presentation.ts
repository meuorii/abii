import type { QuestionResult } from "./types";

/** The public statement field stores the candidate itself, including multiline Items answers. */
export function proposedAnswer(statement?: string): string {
  return statement?.trim() ? statement : "Proposed answer unavailable.";
}

export function truthJudgment(result: QuestionResult, submittedFallback: boolean | null = null) {
  if (typeof result.selectedTruth === "boolean") {
    return { submitted: result.selectedTruth, expected: result.correct ? result.selectedTruth : !result.selectedTruth };
  }
  const savedTruth = /^That statement is (true|false)\b/i.exec(result.explanation)?.[1];
  if (savedTruth) {
    const expected = savedTruth.toLowerCase() === "true";
    return { submitted: result.correct ? expected : !expected, expected };
  }
  return {
    submitted: submittedFallback,
    expected: submittedFallback === null ? null : result.correct ? submittedFallback : !submittedFallback,
  };
}

export function truthSegmentTone(value: boolean, selected: boolean | null, judgment: ReturnType<typeof truthJudgment> | null) {
  if (!judgment) return value === selected ? "selected" : "neutral";
  if (value === judgment.expected) return "correct";
  if (value === judgment.submitted) return "incorrect";
  return "neutral";
}
