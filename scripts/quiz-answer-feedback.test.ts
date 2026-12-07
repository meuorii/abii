import assert from "node:assert/strict";
import test from "node:test";
import { getQuizAnswerFeedbackContent } from "../lib/quiz/answer-feedback";
import type { PublicQuestion, QuestionResult } from "../lib/quiz/types";

function question(type: PublicQuestion["type"], options?: string[]): PublicQuestion {
  return { index: 0, type, prompt: "Prompt", hint: null, options, round: 1, cardIndex: 0 };
}

function result(overrides: Partial<QuestionResult> = {}): QuestionResult {
  return { correct: false, correctAnswer: "Expected answer", explanation: "Expected answer.", ...overrides };
}

test("True or False feedback separates the saved truth value from the flashcard answer", () => {
  const falseQuestion = question("true-false");
  const correctFalse = getQuizAnswerFeedbackContent(falseQuestion, result({ correct: true, selectedTruth: false, correctAnswer: "Push\nPop" }));
  assert.equal(correctFalse.responseText, "Your judgment: False. Correct judgment: False.");
  assert.equal(correctFalse.answerLabel, "Actual flashcard answer");
  assert.equal(correctFalse.answer, "Push\nPop");

  const incorrectFalse = getQuizAnswerFeedbackContent(falseQuestion, result({ selectedTruth: true, correctAnswer: "Push\nPop" }));
  assert.equal(incorrectFalse.responseText, "Your judgment: True. Correct judgment: False.");
  assert.equal(incorrectFalse.answer, "Push\nPop");

  const incorrectTrue = getQuizAnswerFeedbackContent(falseQuestion, result({ selectedTruth: false, correctAnswer: "Push", explanation: "That statement is true. Explanation." }));
  assert.equal(incorrectTrue.responseText, "Your judgment: False. Correct judgment: True.");
});

test("feedback resolves all saved correct-answer representations without splitting ordinary commas", () => {
  assert.equal(getQuizAnswerFeedbackContent(question("multiple-choice", ["A", "B", "C"]), result({ correctIndex: 1 })).answer, "B");
  assert.equal(getQuizAnswerFeedbackContent(question("identification"), result({ correctAnswer: "A, B" })).answer, "A, B");
  assert.deepEqual(getQuizAnswerFeedbackContent(question("enumeration-multiple-choice", ["Push\nPop"]), result({ correctIndex: 0 })).answer, ["Push", "Pop"]);
  assert.deepEqual(getQuizAnswerFeedbackContent(question("enumeration-identification"), result({ correctItems: ["Push", "Pop"] })).answer, ["Push", "Pop"]);
  assert.equal(getQuizAnswerFeedbackContent(question("enumeration-identification"), result({ correctAnswer: "A, B" })).answer, "A, B");
});
