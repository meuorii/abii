import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { candidates } from "@/lib/smart-import/cards";
import { toPublicSession } from "@/lib/quiz/service";
import type { QuizType } from "@/lib/quiz/types";

const original = "[Question] The board appointed Ana secretary. Which word names Ana’s new role? [A] board [B] appointed [C] Ana [D] secretary [Answer] secretary [Review] MC [Hint] Look at what changed for Ana. [Explanation] Secretary names the role Ana received.";
const additional = "[Question] The chair named Luis treasurer. Which word names his new role? [A] chair [B] named [C] Luis [D] treasurer [Answer] treasurer [Review] MC [Hint] Look at what changed for Luis. [Explanation] Treasurer names the role Luis received.";

test("all four prompt strategies use distinct construction and coverage rules", () => {
  for (const exam of [false, true]) for (const comprehensive of [false, true]) {
    const prompt = structuredPrompt({ exam, comprehensive, hints: true, explanations: true });
    assert.equal(prompt.includes("put the description in the question and ask for the term"), !exam);
    assert.equal(prompt.includes("preserve every valid in-scope original"), exam);
    assert.equal(prompt.includes("beyond supplied references"), comprehensive);
    assert.equal(prompt.includes("New scenarios may test supported objectives"), !comprehensive);
    assert.match(prompt, /disputed items separately.*separate code block/);
    const examples = parsePaste(prompt.split("\n").filter(line => line.startsWith("[Question]")).join("\n"), "structured");
    assert.deepEqual(examples.issues, []);
    assert.ok(examples.cards.every(card => card.hint && card.explanation && !card.supportIssue));
    if (exam) {
      assert.match(prompt, /original sequence, wording, instructions.*intentional errors and choice order/);
      assert.match(prompt, /internally analyze stems.*reasoning.*distractors/i);
      assert.match(prompt, /unless the learner explicitly requests style-reference-only use/i);
      assert.ok(!prompt.includes("topmost node of a tree"));
    }
  }
});

test("mocked import output preserves source wording and distractors, and diagnostics stay outside the records", () => {
  const exact = original.replace("[B] appointed", "[B] appoint'd");
  const parsed = parsePaste([exact, additional].join("\n"), "structured");
  assert.deepEqual(parsed.issues, []);
  assert.match(parsed.cards[0].question, /appointed Ana secretary/);
  assert.deepEqual(parsed.cards[0].customDistractors, ["board", "appoint'd", "Ana"]);
  assert.equal(parsed.cards[1].answer, "treasurer");
  const issueReport = "Item 9 could not be imported because one choice is unreadable.";
  assert.equal(parsePaste("\x60\x60\x60text\n" + exact + "\n\x60\x60\x60\n" + issueReport, "structured").cards.length, 0);
});

test("Smart Import flags answer-bearing guidance for review while retaining verbatim evidence validation", () => {
  const passage = { source: "Page 1", ref: 1, text: "A stack follows last in, first out. The newest item is removed first." };
  const row = { question: "Which structure follows last in, first out?", answers: ["stack"], ref: 1,
    excerpt: passage.text, explanation: "A stack removes the newest item first.", hint: "Think about the order items leave." };
  const sample = (patch: object) => candidates(JSON.stringify({ cards: [{ ...row, ...patch }] }), [passage], 3);
  assert.equal(sample({}).cards[0].explanation, row.explanation);
  assert.equal(sample({}).cards[0].supportIssue?.field, "explanation");
  assert.equal(sample({ answers: ["queue"] }).cards.length, 0);
  assert.equal(sample({ excerpt: "A stack is a queue." }).cards.length, 0);
  assert.equal(sample({ hint: "Stack" }).cards[0].supportIssue?.field, "hint");
});

test("active snapshots for all five renderers withhold legacy rationales and respect prior Hint authorizations", () => {
  const renderers: QuizType[] = ["multiple-choice", "identification", "true-false", "enumeration-multiple-choice", "enumeration-identification"];
  for (const type of renderers) {
    const snapshot = {
      type, flashcardId: new Types.ObjectId(), prompt: "Question", expectedAnswer: "private answer", options: ["Display choice"],
      hint: "old clue", hintRevealed: true, explanation: "Legacy rationale about the private answer.",
      gradedExplanation: type.startsWith("enumeration") ? undefined : "Rationale about the private answer.",
      answered: false,
    };
    const session = { _id: new Types.ObjectId(), type: "random", status: "active", questions: [snapshot] } as unknown as Parameters<typeof toPublicSession>[0];
    const active = toPublicSession(session);
    assert.equal(active.questions[0].hint, "old clue");
    assert.doesNotMatch(JSON.stringify(active), /private answer|Rationale|rationale|correctIndex/);
    assert.deepEqual(active.results, {});
    Object.assign(snapshot, { answered: true, correct: false, userAnswer: "Wrong" });
    const resumed = toPublicSession(session);
    assert.equal(resumed.results[0].gradedExplanation, snapshot.gradedExplanation ?? snapshot.explanation);
    assert.equal(resumed.results[0].correct, false);
    assert.doesNotMatch(JSON.stringify(resumed.questions), /old clue|private answer|Rationale|rationale/);
  }
});
