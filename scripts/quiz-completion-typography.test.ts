import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { questionReviewAnswers } from "../lib/quiz/option-display";
import type { PublicQuestion, QuestionResult } from "../lib/quiz/types";

const question = (type: PublicQuestion["type"]): PublicQuestion => ({ type, index: 0, prompt: "Name the items", hint: null, round: 1, cardIndex: 0 });
const result = (fields: Partial<QuestionResult> = {}): QuestionResult => ({ correct: false, correctAnswer: "Push, Pop", explanation: "", ...fields });

test("Answer Review preserves list order, duplicate items, embedded punctuation and empty slots", () => {
  const typed = ["Push, front", "", "Push, front"];
  const values = questionReviewAnswers(question("enumeration-identification"), result({ userAnswers: typed, correctItems: ["Pop", "Push", "Pop"] }));
  assert.deepEqual(values.submitted, ["Push, front", "No answer", "Push, front"]);
  assert.equal(values.correct, "Pop, Push, Pop");
  assert.deepEqual(typed, ["Push, front", "", "Push, front"]);
  assert.equal(questionReviewAnswers(question("enumeration-identification"), result({ userAnswers: [] })).submitted, "No answer");
});

test("Answer Review recognizes generated option lists and explicitly structured True or False statements", () => {
  const options = ["Pop\r\nPush\r\nPop"];
  assert.deepEqual(questionReviewAnswers({ ...question("enumeration-multiple-choice"), options }, result({ selectedIndex: 0 })), {
    submitted: "Pop, Push, Pop", correct: "Push, Pop", statement: undefined,
  });
  assert.equal(questionReviewAnswers({ ...question("enumeration-multiple-choice"), options }, result()).submitted, "Answer not available");
  assert.deepEqual(questionReviewAnswers({ ...question("true-false"), statement: "Pop\nPush" }, result({ selectedTruth: false, correctItems: ["Push", "Pop"] })), {
    submitted: "False", correct: "Push, Pop", statement: "Pop, Push",
  });
});

test("ordinary multiline selections, answers and statements remain verbatim", () => {
  const ordinary = "First line\nSecond line, with punctuation";
  assert.deepEqual(questionReviewAnswers(question("identification"), result({ userAnswer: ordinary, correctAnswer: ordinary })), {
    submitted: ordinary, correct: ordinary, statement: undefined,
  });
  assert.equal(questionReviewAnswers({ ...question("multiple-choice"), options: [ordinary] }, result({ selectedIndex: 0 })).submitted, ordinary);
  assert.equal(questionReviewAnswers({ ...question("true-false"), statement: ordinary }, result()).statement, ordinary);
});

test("the added list structure is only exposed for answered, completed results", async () => {
  const service = await readFile("lib/quiz/service.ts", "utf8");
  const publicResults = service.slice(service.indexOf("export function toPublicSession"), service.indexOf("  const mastery: Record<number, number>"));
  assert.match(publicResults, /if \(!q.answered\) return;[\s\S]*?if \(session.status === "completed" && q.expectedItems\?\.length && \(type === "true-false" \|\| type === "enumeration-multiple-choice"\)\) \{[\s\S]*?result.correctItems = q.expectedItems/);
});

test("results have two semantic attempt cards and share their geometry with neutral loading placeholders", async () => {
  const [page, skeleton] = await Promise.all([
    readFile("components/review/quiz-completion.tsx", "utf8"),
    readFile("components/review/review-skeletons.tsx", "utf8"),
  ]);
  assert.equal((page.match(/<AttemptCard label=/g) ?? []).length, 2);
  assert.match(page, /bg-success-bg text-success-text/);
  assert.match(page, /bg-error-bg text-error-text/);
  for (const part of ["grid", "mastery", "attempts", "attemptCard", "attemptCount", "metadata"]) {
    assert.ok(page.includes("completionScore." + part) && skeleton.includes("completionScore." + part), part);
  }
  assert.doesNotMatch(page, /<Metric label=/);
});
