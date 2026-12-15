import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { answerPayload, choiceShortcut, plainKey, readAutoSubmit } from "../lib/quiz/answer-interaction";
import { learningStatus } from "../lib/quiz/learning-status";
import { MASTERY_STREAK } from "../lib/quiz/config";
import type { PublicQuestion } from "../lib/quiz/types";

const session = readFileSync("components/review/quiz-session.tsx", "utf8");
const q: PublicQuestion = { type: "multiple-choice", prompt: "?", hint: null, index: 7, round: 2, cardIndex: 1, options: ["A", "B", "C", "D"] };

test("selection shortcuts preserve displayed indices and both Boolean values", () => {
  for (const type of ["multiple-choice", "enumeration-multiple-choice"] as const) {
    const question = { ...q, type };
    for (let i = 0; i < 4; i++) {
      const choice = choiceShortcut(question, String(i + 1));
      assert.deepEqual(answerPayload(question, choice, "", []), { selectedIndex: i });
    }
    assert.equal(choiceShortcut({ ...question, options: ["only"] }, "2"), null);
    for (const key of ["0", "5", "ArrowDown", "t"]) assert.equal(choiceShortcut(question, key), null);
    assert.equal(answerPayload(question, 4, "", []), null);
  }
  const truth = { ...q, type: "true-false" as const };
  for (const key of ["t", "T", "f", "F"]) {
    assert.deepEqual(answerPayload(truth, choiceShortcut(truth, key), "", []), { truth: key.toLowerCase() === "t" });
  }
  assert.equal(answerPayload(truth, 0, "", []), null);
  assert.equal(choiceShortcut(truth, "1"), null);
});

test("typed answers preserve server normalization and allow partial enumeration", () => {
  const id = { ...q, type: "identification" as const };
  assert.equal(answerPayload(id, null, "  ", []), null);
  assert.deepEqual(answerPayload(id, null, " A ", []), { answer: " A " });
  assert.equal(choiceShortcut(id, "1"), null);
  const list = { ...q, type: "enumeration-identification" as const, itemCount: 3 };
  assert.equal(answerPayload(list, null, "", [" ", "", ""]), null);
  assert.deepEqual(answerPayload(list, null, "", [" A ", "", "C", "extra"]), { answers: ["A", "C"] });
  assert.match(session, /field < itemCount - 1\) itemRefs.current\[field \+ 1\]\?\.focus\(\);\s*else event.currentTarget.form\?\.requestSubmit/);
  assert.match(session, /onKeyDown=\{event => typedEnter\(event\)\}/);
  assert.match(session, /enumTyped.filter\(item => item.trim\(\)\).length\} of \{itemCount\} filled/);
});

test("keyboard guards cover IME, repeats, editable targets, dialogs and native continuation", () => {
  const key = { defaultPrevented: false, isComposing: false, keyCode: 13, repeat: false, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  assert.ok(plainKey(key));
  for (const name of Object.keys(key)) assert.equal(plainKey({ ...key, [name]: name === "keyCode" ? 229 : true }), false);
  assert.match(session, /!plainKey\(event\) \|\| modalOpen\(\).*busyRef/);
  assert.match(session, /isContentEditable.*input,textarea,select/);
  assert.match(session, /result && event.key === "Enter"[\s\S]*?button,a,summary[\s\S]*?nextRef.current\(\)/);
  assert.match(session, /if \(autoSubmit\) setRadioFocus\(next\);\s*else select\(next\)/);
  assert.match(session, /pointer: coarse[\s\S]*?field.focus\(\{ preventScroll: true \}\)/);
});

test("preferences are independent and explicit selection alone starts automatic checking", () => {
  for (const value of [null, "invalid", "true", "0"]) assert.equal(readAutoSubmit(value), true);
  assert.equal(readAutoSubmit("false"), false);
  assert.equal(session.match(/if \(autoSubmit\) void submit\(next\)/g)?.length, 2);
  assert.match(session, /choice === undefined \? draft : answerPayload\(question, choice/);
  assert.doesNotMatch(session.slice(0, session.indexOf("async function submit")), /\bsubmit\(/);
  assert.match(session, /abii-auto-submit[\s\S]*?abii-auto-next/);
  assert.match(session, /\[2, 3, 5\].includes/);
  assert.match(session, /result\?\.correct \? autoSeconds : autoSeconds \* 2/);
  assert.match(session, /!autoNext \|\| !hasResult .*exitConfirm \|\| busy \|\| error/);
  assert.match(session, /return \(\) => clearInterval\(timer\)/);
});

test("one answer path locks synchronously, reconciles exact retries and accepts only confirmed current results", () => {
  const submit = session.slice(session.indexOf("async function submit"), session.indexOf("async function next"));
  assert.equal((session.match(/\/answer\x60/g) ?? []).length, 1);
  assert.match(submit, /retryBody \?\? JSON.stringify\(\{ questionIndex: question.index, ...payload \}\)/);
  assert.match(submit, /busyRef.current = true[\s\S]*?await fetch[\s\S]*?activeAttempt.current !== attempt[\s\S]*?typeof data\?\.result\?\.correct !== "boolean"[\s\S]*?setRetryBody\(body\)[\s\S]*?return;[\s\S]*?setResults/);
  assert.match(submit, /catch \{[\s\S]*?setRetryBody\(body\)/);
  assert.match(submit, /if \(!data.duplicate\) notifyAchievementActivity/);
  assert.match(submit, /getAnswerSound\(saved, data.duplicate\)/);
  assert.match(session, /async function next[\s\S]*?busyRef.current = true[\s\S]*?if \(!isLast\)/);
});

test("attempt snapshots distinguish unknown, new, due, retry and selected-mode mastery", () => {
  const now = new Date("2026-01-01");
  const history = (result: string, nextReviewAt: string | null) => new Map([["card", { result, nextReviewAt }]]);
  const mastered = new Map([["card", MASTERY_STREAK]]);
  const later = history("correct", "2026-01-02");
  assert.equal(learningStatus("card", undefined, mastered, now), undefined);
  assert.equal(learningStatus("card", new Map(), new Map(), now), "new");
  assert.equal(learningStatus("card", new Map(), mastered, now, { incorrectLastRound: false }), undefined);
  assert.equal(learningStatus("card", later, mastered, now, { incorrectLastRound: true }), "practice");
  assert.equal(learningStatus("card", history("correct", "2026-01-01"), mastered, now), "scheduled");
  assert.equal(learningStatus("card", history("wrong", "2025-12-31"), mastered, now), "practice");
  assert.equal(learningStatus("card", later, new Map(), now), "learning");
  assert.equal(learningStatus("card", later, mastered, now), "mastered");
  for (const records of [history("wrong", null), history("unknown", "2026-01-02"), history("correct", "bad")]) {
    assert.equal(learningStatus("card", records, mastered, now), undefined);
  }
  const service = readFileSync("lib/quiz/service.ts", "utf8");
  assert.match(service, /loadLatestReviewSchedules\(userId, scopeCards/);
  assert.match(service, /computeStreaks\(userId, reviewed, type\)/);
  assert.match(service, /learningStatus: learningStatus\(String\(q.flashcardId\), schedules, streaks, now, prior\)/);
  const projection = service.slice(service.indexOf("export function toPublicSession"), service.indexOf("const results:", service.indexOf("export function toPublicSession")));
  assert.match(projection, /learningStatus: q.learningStatus/);
  assert.doesNotMatch(projection, /expectedAnswer:|correctIndex:|truth:|expectedItems:|loadLatestReviewSchedules/);
});

test("one header status, renderer label, graded feedback, split controls and persistent action", () => {
  assert.equal(session.match(/<StatusIcon /g)?.length, 1);
  assert.match(session, /quizProgressTrack[\s\S]*?<StatusIcon[\s\S]*?questionTypeLabel\(question.type\)[\s\S]*?id="question-heading"/);
  const feedback = readFileSync("components/review/quiz-answer-feedback.tsx", "utf8");
  assert.match(feedback, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(session, /result && feedbackContent && gradedAnswer !== undefined && \(\s*<QuizAnswerFeedback/);
  assert.equal((session.match(/<QuizAnswerFeedback\b/g) ?? []).length, 1);
  assert.doesNotMatch(feedback, /How to answer|guidance\.png/);
  assert.match(session, /useState<Record<number, QuestionResult>>\(initial.results\)/);
  assert.match(session, /typeof data\?\.result\?\.correct !== "boolean"[\s\S]*?return;[\s\S]*?setResults/);
  assert.match(feedback, /correct \? "bg-success-bg" : "bg-error-bg"/);
  assert.match(feedback, /quiz-answer-feedback-enter/);
  assert.match(readFileSync("app/globals.css", "utf8"), /prefers-reduced-motion: reduce[\s\S]*?\.quiz-answer-feedback-enter[^\n]*animation: none/);
  assert.match(session, /checked=\{autoSubmit\}[\s\S]*?checked=\{autoNext\}[\s\S]*?Show Hint[\s\S]*?<Button ref=\{primaryRef\}/);
  for (const label of ["Check Answer", "Submit Answer", "Checking…", "Retry Answer", "Next Question", "Finish Round"]) assert.ok(session.includes(label));
  const skeleton = readFileSync("components/review/review-skeletons.tsx", "utf8");
  for (const part of ["quizMetadata", "quizProgressTrack", "reviewSpacing.automatic", "reviewSpacing.sessionPrimary", "reviewSpacing.sessionActions"]) {
    assert.ok(session.includes(part) && skeleton.includes(part));
  }
  assert.match(skeleton, /renderer === "enumeration-identification" && bar/);
});
