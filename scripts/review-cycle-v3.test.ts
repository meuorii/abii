import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { attemptReport, filterAttempts, hasEligibleReview } from "../lib/quiz/completion-reporting";
import { modeGrid, reviewAttemptList, setupBand } from "../components/review/review-layout";
import { isEligible, prepareCard } from "../lib/quiz/builder";
import type { PublicQuestion, QuestionResult } from "../lib/quiz/types";

const renderers = ["multiple-choice", "enumeration-multiple-choice", "identification", "enumeration-identification", "true-false", "multiple-choice"] as const;
const questions: PublicQuestion[] = renderers.map((type, index) => ({
  index, type, prompt: "Prompt", hint: null, cardIndex: index === 5 ? 0 : index, round: index === 5 ? 2 : 1,
}));
const grading: Record<number, QuestionResult> = Object.fromEntries([true, false, true, false, true, true].map((correct, index) => [
  index, { correct, correctAnswer: "Answer", explanation: "" },
]));

test("completion counts each saved attempt once and folds both enumeration renderers into their reporting category", () => {
  const report = attemptReport([...questions, questions[0]], grading);
  assert.deepEqual(report.performance.map(({ category, correct, total }) => [category, correct, total]), [
    ["multiple-choice", 2, 3], ["identification", 1, 2], ["true-false", 1, 1],
  ]);
  assert.deepEqual(report.attempts.map(({ number }) => number), [6, 5, 4, 3, 2, 1]);
});

test("combined result filters keep applicable counts and original saved attempt numbering", () => {
  const report = attemptReport(questions, grading);
  const result = filterAttempts(report.attempts, "multiple-choice", "incorrect");
  assert.deepEqual(result.counts, { all: 3, correct: 2, incorrect: 1 });
  assert.deepEqual(result.attempts.map(({ number }) => number), [2]);
  assert.equal(filterAttempts(report.attempts, "true-false", "incorrect").attempts.length, 0);
});

test("unused categories stay present and unanswered questions do not inflate attempts", () => {
  const report = attemptReport(questions, { 1: grading[1] });
  assert.deepEqual(report.performance.map(({ total }) => total), [1, 0, 0]);
  assert.deepEqual(report.attempts.map(({ number }) => number), [2]);
});

test("setup requires an available scope, eligible questions and no pending start", () => {
  assert.equal(hasEligibleReview(true, 1, false), true);
  assert.equal(hasEligibleReview(false, 4, false), false);
  assert.equal(hasEligibleReview(true, 0, false), false);
  assert.equal(hasEligibleReview(true, null, false), false);
  assert.equal(hasEligibleReview(true, 4, true), false);
});

test("a scope with one standard card can still offer Identification and Mixed", () => {
  const card = prepareCard({ _id: "one", subjectId: "subject", question: "Capital of France?", answer: "Paris" });
  assert.ok(card);
  assert.equal(isEligible(card, "multiple-choice", [card]), false);
  assert.equal(isEligible(card, "identification", [card]), true);
  assert.equal(isEligible(card, "random", [card]), true);
});

test("category and outcome filtering leave the overall report intact", () => {
  const { attempts, performance } = attemptReport(questions, grading);
  const totals = performance.map(row => row.total);
  assert.deepEqual(filterAttempts(attempts, null, "incorrect").attempts.map(row => row.number), [4, 2]);
  assert.deepEqual(filterAttempts(attempts, "identification", "correct").attempts.map(row => row.number), [3]);
  assert.equal(attempts.length, 6);
  assert.deepEqual(performance.map(row => row.total), totals);
  assert.equal(performance.reduce((sum, row) => sum + row.total, 0), attempts.length);
});

test("question list owns its adaptive height and filter-scroll reset", async () => {
  const completion = await readFile("components/review/quiz-completion.tsx", "utf8");
  assert.match(reviewAttemptList, /360px.*420px.*480px/);
  assert.match(reviewAttemptList, /overflow-y-auto.*scrollbar-gutter:stable/);
  assert.doesNotMatch(reviewAttemptList, /overscroll-(contain|none)/);
  assert.match(completion, /list\.current\.scrollTop = 0/);
  assert.match(completion, /aria-expanded=\{open\}/);
  assert.match(completion, /\{open && <div[^\n]+<AnswerDetails/);
});

test("Overview and Setup share responsive layout contracts and initial reveal gate", async () => {
  const [queue, frame] = await Promise.all([
    readFile("components/review/due-review-queue.tsx", "utf8"),
    readFile("components/review/review-frame.tsx", "utf8"),
  ]);
  assert.match(queue, /overflow-x-auto/);
  assert.match(queue, /whitespace-nowrap/);
  assert.match(setupBand, /grid-cols-12/);
  assert.match(modeGrid, /grid-cols-2.*grid-cols-4/);
  assert.match(frame, /watchDashboardArtwork/);
  assert.match(frame, /setTimeout/);
  assert.match(frame, /revealOnFocus/);
  assert.match(frame, /\{ready && children\}/);
});
