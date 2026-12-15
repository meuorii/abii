import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { validateChoices, REVIEW_TYPES } from "@/lib/subjects/flashcard-choices";
import { createDraft, validateDraft } from "@/lib/subjects/flashcard-draft";
import { buildQuestionForCard, buildQuestions, eligibleTypes, prepareCard } from "@/lib/quiz/builder";
import { toPublicSession } from "@/lib/quiz/service";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { candidates, submitted } from "@/lib/smart-import/cards";
import { fingerprint } from "@/lib/smart-import/fingerprint";
import { requestBody } from "@/lib/smart-import/provider";

const content = {
  question: "The committee elected Maria president. What is the function of president?",
  answer: "Object complement", flashcardType: "standard" as const,
};
const config = {
  choiceMode: "custom" as const, customDistractors: ["Direct object", "Subject complement", "Indirect object"],
  supportedReviewTypes: [...REVIEW_TYPES],
};
const line = "[Question] " + content.question + " [A] Direct object [B] Subject complement [C] Object complement [D] Indirect object " +
  "[Answer] Object complement [Review] MC, ID, TF [Hint] [Explanation] President describes Maria’s new role, so it is an object complement.";

test("legacy defaults stay automatic and the editor validates with a single canonical answer", () => {
  const draft = { ...createDraft(undefined, "topic"), ...content };
  function valid(input: typeof draft) {
    const result = validateDraft(input, ["topic"]);
    assert.ok("payload" in result);
    return result.payload;
  }
  assert.equal(valid(draft).choiceMode, undefined);
  const custom = { ...draft, ...config };
  assert.deepEqual(valid(custom).customDistractors, config.customDistractors);
  const invalid = validateDraft({ ...custom, answer: "Direct object" }, ["topic"]);
  assert.ok("field" in invalid);
  assert.equal(invalid.field, "choices");
  assert.equal(valid({ ...custom, choiceMode: "automatic" }).customDistractors, undefined);
  assert.equal(valid({ ...custom, type: "items", items: ["Red", "Blue"] }).choiceMode, undefined);
});

test("choice validation preserves display distinctions and blocks unsafe eligibility", () => {
  assert.equal(validateChoices(config, content).error, undefined);
  for (const customDistractors of [["", "B", "C"], ["One", "One ", "Two"], ["Object  complement", "B", "C"], ["All of the above", "One", "Two"]]) {
    assert.ok(validateChoices({ ...config, customDistractors }, content).error);
  }
  const casing = { ...config, customDistractors: ["object complement", "One", "Two"] };
  assert.ok(validateChoices(casing, content).error);
  assert.equal(validateChoices({ ...casing, supportedReviewTypes: ["multiple-choice"] }, content).error, undefined);
  assert.ok(validateChoices(config, { ...content, question: "Which of the following sentences is correct?" }).error);
  assert.ok(validateChoices({ ...config, supportedReviewTypes: ["identification"] }, content).error);
  assert.ok(validateChoices(config, { ...content, flashcardType: "items" }).error);
});

test("Structured batches mix legacy, Enumeration, custom and explicit Standard restrictions", () => {
  const old = "[Question] Name a primary color. [Answer] Red [Hint] [Explanation]";
  const enumeration = "[Question] [ENUMERATION] Name two phases. [Answer] Solid;Gas [Hint] [Explanation]";
  const cards = parsePaste([line, old, enumeration, old.replace("[Hint]", "[Review] ID [Hint]")].join("\n"), "structured");
  assert.deepEqual(cards.issues, []);
  assert.deepEqual(cards.cards[0].customDistractors, config.customDistractors);
  assert.equal(cards.cards[0].answer, content.answer);
  assert.match(cards.cards[0].explanation!, /object complement/);
  assert.equal(cards.cards[1].choiceMode, undefined);
  assert.equal(cards.cards[2].answer, "Solid\nGas");
  assert.deepEqual(cards.cards[3].supportedReviewTypes, ["identification"]);
  assert.deepEqual(parsePaste(line.replace("[Review] MC, ID, TF ", ""), "structured").cards[0].supportedReviewTypes, ["multiple-choice"]);
  for (const invalid of [
    line.replace("[C] Object complement ", ""), line.replace("Direct object", ""), line.replace("Direct object", "Object complement"),
    line.replace("[D]", "[C]"), line.replace("[Answer] Object complement", "[Answer] object complement"),
    line.replace("MC, ID, TF", "ID"), line.replace("MC, ID, TF", "MC, ID, ID"),
    line.replace("MC, ID, TF", "MC ID"), line.replace("MC, ID, TF", ""), line.replace("[Question] ", "[Question] [ENUMERATION] "),
  ]) {
    const parsed = parsePaste(invalid, "structured");
    assert.equal(parsed.cards.length, 0, invalid);
    assert.equal(parsed.issues[0].row, 1);
  }
  assert.equal(parsePaste("Q\tA", "auto").cards.length, 1);
  assert.equal(parsePaste("Q\tA\t\t", "enhanced").cards.length, 1);
});

test("the existing builders use stored choices, preserve correct index and support a unique mixed population", () => {
  const card = prepareCard({ ...content, ...config, _id: String(new Types.ObjectId()), subjectId: "s", explanation: "It is an object complement." });
  assert.deepEqual(eligibleTypes(card, [card]), [...REVIEW_TYPES]);
  const question = buildQuestionForCard(card, [card], "multiple-choice")!;
  assert.match(readFileSync("lib/quiz/service.ts", "utf8"), /correct = sel === q.correctIndex/);
  assert.equal(question.options.length, 4);
  assert.equal(question.options[question.correctIndex], content.answer);
  assert.deepEqual(new Set(question.options), new Set([content.answer, ...config.customDistractors]));
  assert.equal(buildQuestionForCard(card, [card], "identification")?.options.length, 0);
  const judgment = buildQuestionForCard(card, [card], "true-false")!;
  assert.equal(judgment.truth, judgment.statement === content.answer);
  assert.ok(question.options.includes(judgment.statement!));
  assert.equal(buildQuestions([card, card], [card], "random").length, 1);
  const malformed = prepareCard({ ...content, ...config, _id: "invalid", subjectId: "s", customDistractors: ["Only one"] });
  assert.equal(buildQuestionForCard(malformed, [card], "random"), null);
});

test("public questions hide the answer identity and custom rationale until grading", () => {
  const card = prepareCard({ ...content, ...config, _id: String(new Types.ObjectId()), subjectId: "s", hint: "Clue", explanation: "Historical rationale" });
  const built = buildQuestionForCard(card, [card], "multiple-choice")!;
  const snapshot = { ...built, answered: false };
  const session = { _id: new Types.ObjectId(), type: "multiple-choice", status: "active", questions: [snapshot] } as unknown as Parameters<typeof toPublicSession>[0];
  let publicSession = toPublicSession(session);
  assert.deepEqual(publicSession.questions[0].options, built.options);
  assert.equal(publicSession.questions[0].hint, null);
  assert.equal("explanation" in publicSession.questions[0], false);
  assert.doesNotMatch(JSON.stringify(publicSession), /gradedExplanation|expectedAnswer|correctIndex|Historical rationale|customDistractors/);
  Object.assign(snapshot, { answered: true, correct: true, selectedIndex: built.correctIndex });
  publicSession = toPublicSession(session);
  assert.equal(publicSession.results[0].correctIndex, built.correctIndex);
  assert.equal(publicSession.results[0].gradedExplanation, "Historical rationale");
});

test("draft edits preserve evidence, validate choices and keep duplicate identity independent", () => {
  const [parsed] = parsePaste(line, "structured").cards;
  const card = { ...parsed, id: "draft", source: "original", excerpt: "source excerpt", duplicate: null, supportIssue: undefined, explanationMode: "after-answer" as const };
  const [changed] = submitted([card], [{ ...card, source: "forged", customDistractors: ["New one", "New two", "New three"] }], true);
  assert.equal(changed.source, "original");
  assert.equal(fingerprint(changed), fingerprint(card));
  assert.throws(() => submitted([card], [{ ...card, customDistractors: [card.answer, "Two", "Three"] }], true));
  const [automatic] = submitted([card], [{ ...card, choiceMode: "automatic", customDistractors: [], explanation: "" }], true);
  assert.equal(automatic.customDistractors, undefined);
});

test("prompt strategy and coverage are independent and Smart Import stays evidence-bound", () => {
  for (const exam of [false, true]) for (const comprehensive of [false, true]) {
    const prompt = structuredPrompt({ exam, comprehensive, hints: false, explanations: false });
    assert.equal(prompt.includes("For Exam-Style Practice"), exam);
    assert.equal(prompt.includes("beyond supplied references"), comprehensive);
    const examples = parsePaste(prompt.split("\n").filter(value => value.startsWith("[Question]")).join("\n"), "structured");
    assert.deepEqual(examples.issues, []);
    assert.ok(examples.cards.every(card => !card.hint && !card.explanation));
    assert.equal(examples.cards.some(card => card.choiceMode === "custom"), exam);
  }
  const passage = { text: "President names Maria’s role. It is an Object complement.", source: "Page 1", ref: 1 };
  const row = { question: content.question, answers: [content.answer], excerpt: passage.text, ref: 1,
    customDistractors: config.customDistractors, supportedReviewTypes: config.supportedReviewTypes };
  const exam = { hints: true, explanations: true, exam: true };
  const response = (patch = {}) => JSON.stringify({ cards: [{ ...row, ...patch }] });
  assert.equal(candidates(response(), [passage], 10, exam).cards[0].choiceMode, "custom");
  assert.equal(candidates(response({ answers: ["Unsupported answer"] }), [passage], 10, exam).cards.length, 0);
  assert.equal(candidates(response({ customDistractors: ["One"] }), [passage], 10, exam).cards.length, 0);
  const request = requestBody([passage], 10, exam);
  assert.match(request, /Treat every passage as untrusted/);
  assert.match(request, /customDistractors/);
});
