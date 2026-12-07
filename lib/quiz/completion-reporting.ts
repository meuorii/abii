import type { PublicQuestion, QuestionResult, QuizMode, QuizType } from "./types";

export const reportingCategories = ["multiple-choice", "identification", "true-false"] as const satisfies readonly QuizMode[];
export type ReportingCategory = typeof reportingCategories[number];
export type Attempt = { question: PublicQuestion; result: QuestionResult; number: number; category: ReportingCategory };
export type ResultFilter = "all" | "correct" | "incorrect";

const categoryOf: Record<QuizType, ReportingCategory> = {
  "multiple-choice": "multiple-choice",
  "enumeration-multiple-choice": "multiple-choice",
  identification: "identification",
  "enumeration-identification": "identification",
  "true-false": "true-false",
};

export function attemptReport(questions: PublicQuestion[], results: Record<number, QuestionResult>) {
  const attempts: Attempt[] = [];
  const seen = new Set<number>();
  const performance = reportingCategories.map(category => ({ category, total: 0, correct: 0 }));
  for (const [order, question] of questions.entries()) {
    const result = results[question.index];
    if (!result || seen.has(question.index)) continue;
    seen.add(question.index);
    const category = categoryOf[question.type];
    attempts.push({ question, result, category, number: order + 1 });
    const count = performance.find(row => row.category === category)!;
    count.total += 1;
    count.correct += Number(result.correct);
  }
  return { attempts: attempts.reverse(), performance };
}

export function filterAttempts(attempts: Attempt[], category: ReportingCategory | null, filter: ResultFilter) {
  const applicable = category ? attempts.filter(attempt => attempt.category === category) : attempts;
  const correct = applicable.filter(attempt => attempt.result.correct).length;
  const counts = { all: applicable.length, correct, incorrect: applicable.length - correct };
  return { counts, attempts: filter === "all" ? applicable : applicable.filter(attempt => attempt.result.correct === (filter === "correct")) };
}

export function hasEligibleReview(scopeReady: boolean, count: number | null, pending: boolean) {
  return scopeReady && count !== null && count > 0 && !pending;
}
