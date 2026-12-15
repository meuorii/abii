import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { proposedAnswer, truthJudgment, truthSegmentTone } from "../lib/quiz/true-false-presentation";
import type { QuestionResult } from "../lib/quiz/types";
import { setupChoiceGeometry, truthSegment, truthTrack } from "../components/review/review-layout";

function grade(correct: boolean, selectedTruth?: boolean, explanation = ""): QuestionResult {
  return { correct, selectedTruth, explanation, correctAnswer: "Actual flashcard answer" };
}

test("candidate display preserves original values and handles missing legacy statements neutrally", () => {
  for (const candidate of ["LIFO", "The answer is “quoted”.", "  exact value  ", "Array\nQueue\nStack", "x := 2, if y > 13", "long ".repeat(100)]) {
    assert.equal(proposedAnswer(candidate), candidate);
  }
  assert.equal(proposedAnswer(undefined), "Proposed answer unavailable.");
  assert.equal(proposedAnswer("\n "), "Proposed answer unavailable.");
});

test("True and False identify both judgments for all four saved grading combinations", () => {
  for (const selected of [true, false]) {
    const correct = truthJudgment(grade(true, selected));
    assert.deepEqual(correct, { submitted: selected, expected: selected });
    assert.equal(truthSegmentTone(selected, selected, correct), "correct");
    assert.equal(truthSegmentTone(!selected, selected, correct), "neutral");

    const incorrect = truthJudgment(grade(false, selected));
    assert.deepEqual(incorrect, { submitted: selected, expected: !selected });
    assert.equal(truthSegmentTone(selected, selected, incorrect), "incorrect");
    assert.equal(truthSegmentTone(!selected, selected, incorrect), "correct");
  }
});

test("ungraded selection uses brand state and legacy grading uses only authoritative data", () => {
  assert.equal(truthSegmentTone(true, null, null), "neutral");
  assert.equal(truthSegmentTone(false, false, null), "selected");
  assert.equal(truthSegmentTone(true, false, null), "neutral");
  assert.deepEqual(truthJudgment(grade(false, undefined, "That statement is false. The correct answer is FIFO.")), { submitted: true, expected: false });
  assert.deepEqual(truthJudgment(grade(true, undefined, "No saved judgment")), { submitted: null, expected: null });
  assert.deepEqual(truthJudgment(grade(false, undefined, "No saved judgment"), false), { submitted: false, expected: true });
});

test("the answering card keeps the real prompt, feedback and candidate in order", async () => {
  const session = await readFile("components/review/quiz-session.tsx", "utf8");
  assert.match(session, /id="question-heading"[\s\S]*?\{question\.prompt\}[\s\S]*?<QuizAnswerFeedback[\s\S]*?Proposed answer[\s\S]*?proposedAnswer\(question\.statement\)[\s\S]*?Choose your answer/);
  assert.doesNotMatch(session, /Is this the correct answer to the question below/);
  assert.match(session, /displayEnumerationOption\(option\)/);
  assert.match(await readFile("lib/quiz/answer-interaction.ts", "utf8"), /typeof choice === "boolean" \? \{ truth: choice \}/);
  assert.match(session, /if \(busyRef\.current \|\| result \|\| !question .*?\) return/);
  assert.match(session, /finally \{\s*if \(activeAttempt.current === attempt\) setBusy\(false\)/);
  assert.match(session, /if \(!busy\) busyRef.current = false/);
});

test("True and False use one leading icon and remain locked during saving and after grading", async () => {
  const session = await readFile("components/review/quiz-session.tsx", "utf8");
  const segments = session.slice(session.indexOf('aria-label="True or False"'), session.indexOf('question.type === "identification" && (', session.indexOf('aria-label="True or False"')));
  assert.match(segments, /const Icon = value \? Check : X/);
  assert.equal((segments.match(/<Icon\b/g) ?? []).length, 1);
  assert.doesNotMatch(segments, /SelectionMark|GradedMark|<m\.button/);
  assert.match(segments, /disabled=\{locked\}/);
  assert.match(session, /const locked = busy \|\| Boolean\(result\) \|\| Boolean\(retryBody\)/);
  assert.match(segments, /moveRadioSelection/);
});

test("loading uses the same airy selection geometry and reserves the candidate only for known True or False", async () => {
  const skeleton = await readFile("components/review/review-skeletons.tsx", "utf8");
  const feedback = await readFile("components/review/quiz-answer-feedback.tsx", "utf8");
  assert.match(setupChoiceGeometry.filter, /min-h-20.*88px.*min-h-24/);
  assert.match(setupChoiceGeometry.scope, /76px.*min-h-36.*flex-col.*min-h-40/);
  assert.match(setupChoiceGeometry.mode, /180px.*200px.*220px/);
  assert.match(truthTrack, /grid-cols-2/);
  assert.match(truthSegment, /min-h-14.*60px/);
  assert.match(skeleton, /SetupChoiceSkeleton[\s\S]*?setupChoiceGeometry\[layout\]/);
  assert.match(skeleton, /renderer === "true-false" && <div className=\{proposedAnswerPanel\}/);
  assert.match(skeleton, /renderer === "true-false" \? <div className=\{truthTrack\}/);
  assert.match(feedback, /\["Is the proposed answer correct\?", autoSubmit \? "Choose True or False to check your answer automatically\." : "Choose True or False, then check your answer\."\]/);
});
