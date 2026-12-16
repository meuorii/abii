import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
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
