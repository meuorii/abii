import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Types } from "mongoose";
import { checkSupport } from "@/lib/subjects/learning-support";
import { applySupportRepairs, supportRepairPrompt } from "@/lib/smart-import/support-repair";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { candidates, submitted } from "@/lib/smart-import/cards";
import type { DraftCard } from "@/lib/smart-import/contract";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { buildQuestionForCard, prepareCard } from "@/lib/quiz/builder";
import { hintDecision, hintPeriod } from "@/lib/quiz/hint-policy";
import { toPublicSession } from "@/lib/quiz/service";

const sourceLine = "[Question] The harvested fruits in Mr. Ballesteros’ farm were of different variety. Which noun completes the expression? [A] fruits [B] Mr. Ballesteros [C] farm [D] Variety [Answer] Variety [Review] MC";
const validHint = "Consider how many kinds of fruits are being described.";
const validExplanation = "A noun can name a group or kind. Look at what is being counted or described.";
const draftLine = sourceLine + " [Hint] Choose option D. [Explanation] " + validExplanation;
const card = { question: "The engineer inspected the bridge. Which noun functions as the direct object?", answer: "bridge", flashcardType: "standard" };
const clue = "Think about what receives the action.";
const rule = "A direct object identifies the person or thing that receives the action of a verb.";

test("ordinary source words, distractor words and grammatical tokens remain usable", () => {
  const parsed = parsePaste(sourceLine + " [Hint] " + validHint + " [Explanation] " + validExplanation, "structured");
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.cards[0].hint, validHint);
  assert.equal(parsed.cards[0].explanationMode, "guided");
  assert.equal(checkSupport({ hint: clue, explanation: rule, explanationMode: "guided" }, card).issue, undefined);
  for (const answer of ["is", "are", "a", "the"]) {
    assert.equal(checkSupport({ hint: "Think about the agreement. It is the relationship that matters." }, { ...card, answer }).issue, undefined);
    assert.equal(checkSupport({ hint: "The answer should be " + answer }, { ...card, answer }).issue?.field, "hint");
  }
  assert.equal(checkSupport({ explanation: "Bridge is the direct object because it receives the action.", explanationMode: "guided" }, card).issue?.field, "explanation");
  assert.equal(checkSupport({ explanation: "Bridge is the direct object.", explanationMode: "after-answer" }, card).safe.explanationMode, "after-answer");
  assert.equal(checkSupport({ explanation: "Bridge is the direct object." }, card).safe.explanationMode, undefined);
  assert.equal(checkSupport({ hint: "The calculation gives x = 42." }, { ...card, answer: "42" }).issue?.field, "hint");
  assert.equal(checkSupport({ hint: "Use ice and steam." }, { ...card, flashcardType: "items", answer: "ice\nsteam" }).issue?.field, "hint");
});

test("structural failures remain separate from support issues in Structured and TSV", () => {
  const invalid = sourceLine.replace("[Answer] Variety", "[Answer] farm and fruits");
  const parsed = parsePaste([draftLine, invalid + " [Hint] [Explanation]", "Q"].join("\n"), "structured");
  assert.deepEqual(parsed.issues.map(issue => issue.row), [2, 3]);
  assert.equal(parsed.cards[0].supportIssue?.field, "hint");
  const tsv = parsePaste("Which term?\tTerm\tChoose option B.\t", "enhanced");
  assert.deepEqual(tsv.issues, []);
  assert.equal(tsv.cards[0].supportIssue?.field, "hint");
  assert.equal(parsePaste(sourceLine + " [Hint] " + "x".repeat(1001) + " [Explanation]", "structured").issues[0].code, "field-limit");
});

test("repair resolves only the flagged field and revalidation protects the approval boundary", () => {
  const [parsed] = parsePaste(draftLine, "structured").cards;
  const affected: DraftCard = { ...parsed, id: "draft-1", source: "Pasted row 1", excerpt: "evidence", duplicate: null };
  const ready: DraftCard = { ...affected, id: "draft-2", hint: validHint, supportIssue: undefined };
  const cards = [affected, ready];
  const prompt = supportRepairPrompt(cards);
  assert.match(prompt, /draft-1|Choose option D/);
  assert.doesNotMatch(prompt, /draft-2/);
  const replace = { id: affected.id, field: "hint", value: validHint };
  const [patched, unaffected] = applySupportRepairs(JSON.stringify([replace]), cards);
  assert.strictEqual(unaffected, ready);
  assert.deepEqual(patched, { ...affected, hint: validHint });
  for (const input of [[replace, replace], [{ ...replace, field: "explanation" }], [{ ...replace, id: ready.id }], [{ ...replace, answer: "forged" }]]) {
    assert.throws(() => applySupportRepairs(JSON.stringify(input), cards));
  }
  assert.throws(() => submitted(cards, [affected], true));
  assert.equal(submitted(cards, [patched], true, true)[0].supportIssue, undefined);
  const failedPatch = applySupportRepairs(JSON.stringify([{ ...replace, value: "Select D." }]), cards)[0];
  assert.equal(submitted(cards, [failedPatch], true, true)[0].supportIssue?.field, "hint");
  const hold: DraftCard = { ...affected, hint: validHint, explanation: "Variety is the correct answer.", supportIssue: { field: "explanation", error: "Direct answer" } };
  assert.equal(submitted([hold], [{ ...hold, explanationMode: "after-answer" }], true)[0].explanationMode, "after-answer");
});

test("Smart Import retains questionable support for explicit review and keeps source checks", () => {
  const passage = { ref: 1, source: "Page 1", text: "A stack follows last in, first out. Its newest item is removed first." };
  const row = { question: "Which structure follows last in, first out?", answers: ["stack"], ref: 1,
    excerpt: passage.text, hint: "Recall which item was added most recently.", explanation: "An unrelated dolphin whistles." };
  const payload = (changes: object) => JSON.stringify({ cards: [{ ...row, ...changes }] });
  const [draft] = candidates(payload({}), [passage], 2).cards;
  assert.equal(draft.explanation, row.explanation);
  assert.deepEqual(draft.unverifiedSupport, ["explanation"]);
  assert.throws(() => submitted([draft], [{ ...draft, explanationMode: "after-answer" }]));
  assert.equal(submitted([draft], [{ ...draft, explanation: "" }])[0].supportIssue, undefined);
  assert.equal(candidates(payload({ answers: ["invented"] }), [passage], 2).cards.length, 0);
});

test("new guided snapshots disclose concepts, legacy or renderer-unsafe rationales wait for a result", () => {
  const prepared = prepareCard({ ...card, _id: "card", subjectId: "subject", explanationMode: "guided", explanation: rule, hint: clue });
  const snapshot = { ...buildQuestionForCard(prepared, [prepared], "identification")!, answered: false };
  const legacy = { ...snapshot, explanationMode: undefined, gradedExplanation: "Bridge receives the action.", answered: false };
  const session = { _id: new Types.ObjectId(), type: "identification", status: "active", questions: [snapshot, legacy] } as unknown as Parameters<typeof toPublicSession>[0];
  const wire = toPublicSession(session);
  assert.equal(wire.questions[0].explanation, rule);
  assert.equal(wire.questions[0].hint, null);
  assert.equal(wire.questions[0].hasHint, true);
  assert.doesNotMatch(JSON.stringify(wire), /Bridge receives|expectedAnswer|correctIndex|Think about what receives/);
  assert.equal(hintDecision(snapshot, true, hintPeriod(undefined, "UTC", new Date())).charge, true);
  Object.assign(snapshot, { answered: true, correct: true });
  Object.assign(legacy, { answered: true, correct: false });
  const graded = toPublicSession(session);
  assert.equal(graded.questions[0].explanation, undefined);
  assert.equal(graded.results[0].gradedExplanation, rule);
  assert.equal(graded.results[1].gradedExplanation, legacy.gradedExplanation);
  assert.match(readFileSync("lib/quiz/service.ts", "utf8"), /findIndex\(attempt => !attempt.answered\) !== index/);
});

test("mock transaction retries share one daily allowance across devices and leave invalid attempts uncharged", async () => {
  const now = new Date("2026-03-08T06:00:00Z");
  const period = hintPeriod(undefined, "America/New_York", now);
  assert.equal(period.resetAt.toISOString(), "2026-03-09T04:00:00.000Z");
  // Simulate the serialized commits enforced by the production session and owner writes.
  const receipts = new Set<string>();
  let queue = Promise.resolve();
  const reveal = (attemptId: string, { fail = false, current = true, hint = clue } = {}) => {
    const pending = queue.then(() => {
      const decision = hintDecision({ prompt: card.question, expectedAnswer: card.answer, hint,
        hintRevealed: receipts.has(attemptId) }, current, period);
      if (fail) throw new Error("Write rolled back");
      if (decision.charge) {
        receipts.add(attemptId);
        period.used++;
      }
      return decision;
    });
    queue = pending.then(() => {}, () => {});
    return pending;
  };
  await assert.rejects(reveal("failed", { fail: true }));
  assert.equal((await reveal("wrong-attempt", { current: false })).status, 409);
  assert.equal((await reveal("missing-hint", { hint: "" })).status, 404);
  const repeats = await Promise.all(Array.from({ length: 8 }, () => reveal("session:0")));
  assert.equal(repeats.filter(result => result.charge).length, 1);
  await Promise.all(Array.from({ length: 8 }, (_, index) => reveal("session:" + (index + 1))));
  const final = await Promise.all([reveal("session:9"), reveal("another-session:0")]);
  assert.equal(final.filter(result => result.charge).length, 1);
  assert.equal(final.filter(result => result.status === 429).length, 1);
  assert.equal(period.used, 10);
  assert.equal((await reveal("session:0")).charge, false);
});

test("all four prompt combinations keep topic boundaries, supplied keys, requested count and useful support", () => {
  for (const exam of [false, true]) for (const comprehensive of [false, true]) {
    const prompt = structuredPrompt({ exam, comprehensive, hints: true, explanations: true });
    assert.match(prompt, /10 originals and 50 requested cards.*40 new in-scope applications/);
    assert.match(prompt, /Never silently correct the key/);
    assert.match(prompt, /explicit learner review/);
    assert.match(prompt, /before returning text, check topic scope/i);
    assert.match(prompt, /Before-answer concept guidance/);
    assert.match(prompt, /Ordinary words from the question and choices are fine/);
  }
});
