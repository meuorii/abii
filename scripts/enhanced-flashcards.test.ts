import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { checkSupport } from "@/lib/subjects/learning-support";
import { createDraft, validateDraft } from "@/lib/subjects/flashcard-draft";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { candidates, submitted } from "@/lib/smart-import/cards";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { requestBody, RESERVATION } from "@/lib/smart-import/provider";
import { estimate } from "@/lib/smart-import/prepare";
import { fingerprint } from "@/lib/smart-import/fingerprint";
import { hintBalance, hintPeriod, hintDecision, publicSupport } from "@/lib/quiz/hint-policy";

const card = { question: "What data structure follows FIFO?", answer: "Queue", flashcardType: "standard" as const };
const hint = "Recall the initials of FIFO.";
const explanation = "Data structures have different rules for adding and removing elements.";
const attempt = { prompt: card.question, expectedAnswer: card.answer, hint, explanation };
const now = new Date("2026-12-15T15:59:59Z");
const read = (path: string) => readFileSync(path, "utf8");

test("manual drafts preserve both fields, clear whitespace and revalidate edited answers", () => {
  const draft = { ...createDraft(undefined, "t"), ...card, hint, explanation };
  function valid(input: typeof draft) {
    const result = validateDraft(input, ["t"]);
    assert.ok("payload" in result);
    return result.payload;
  }
  function invalid(input: typeof draft) {
    const result = validateDraft(input, ["t"]);
    assert.ok("error" in result);
    return result.field;
  }
  assert.deepEqual(valid(draft), { ...card, topicId: "t", hint, explanation });
  assert.equal(invalid({ ...draft, answer: "rules" }), "explanation");
  for (const field of ["hint", "explanation"] as const) {
    assert.equal(invalid({ ...draft, [field]: "x".repeat(1001) }), field);
    assert.equal(valid({ ...draft, [field]: "x".repeat(1000) })[field].length, 1000);
    assert.equal(valid({ ...draft, [field]: "   " })[field], "");
  }
});

test("direct, numeric, alias, acronym, combined and item leaks are blocked without substring matching", () => {
  for (const [answer, text] of [["Queue", "A QUEUE."], ["12", "Try 012.00"], ["CPU", "Central processing unit"], ["Queue (line)", "Think of a line"]]) {
    assert.equal(checkSupport({ hint: text }, { ...card, answer }).issue?.field, "hint");
  }
  assert.equal(checkSupport({ hint: "Read the chair label" }, { ...card, answer: "air" }).issue, undefined);
  assert.equal(checkSupport({ hint: "Think of New", explanation: "York has many people" }, { ...card, answer: "New York" }).issue?.field, "explanation");
  assert.equal(checkSupport({ explanation: "Consider ice" }, { ...card, flashcardType: "items", answer: "ice\nsteam" }).issue?.field, "explanation");
  assert.equal(checkSupport({ hint: "Think about a line" }, { ...card, aliases: ["line"] }).issue?.field, "hint");
});

test("enhanced rows preserve positions, reject extra columns and keep classic tab behavior", () => {
  const rows = ["Q\tQueue\t\t" + explanation, "Q\tQueue\t" + hint + "\t", "Q\tQueue\t\t",
    "[ENUMERATION] Which two?\tice;steam\t\t", "Q\tA", "Q\tA\t\t\t", "Q\tQueue\tQueue\t", "\tA\t\t"];
  const result = parsePaste(rows.join("\r\n"), "enhanced");
  assert.deepEqual(result.issues.map(issue => issue.row), [5, 6, 7, 8]);
  assert.equal(result.cards[0].explanation, explanation);
  assert.equal(result.cards[1].hint, hint);
  assert.equal(result.cards[2].hint, undefined);
  assert.equal(result.cards[3].answer, "ice\nsteam");
  assert.equal(parsePaste(rows[0], { field: "\t", record: "\n", literalTabs: true }).cards[0].answer, "Queue\t\t" + explanation);
  assert.equal(parsePaste("Q|A", { field: "|", record: "\n" }).cards[0].answer, "A");
});

test("provider preferences gate optional text independently and retain grounded answers", () => {
  const passage = { ref: 1, text: "Queue is a data structure following FIFO. " + explanation, source: "Page 1" };
  const row = { question: card.question, answers: ["Queue"], ref: 1, excerpt: passage.text, hint, explanation };
  const content = (patch: object) => JSON.stringify({ cards: [{ ...row, ...patch }] });
  for (const hints of [false, true]) for (const explanations of [false, true]) {
    const prefs = { hints, explanations };
    const body = requestBody([passage], 20, prefs);
    const providerPrompt = JSON.parse(body).messages.find((message: { role: string }) => message.role === "system").content;
    for (const prompt of [structuredPrompt(prefs), providerPrompt]) {
      assert.equal(prompt.includes("one short, specific mental cue"), hints);
      assert.equal(prompt.includes("Leave Hint empty."), !hints);
      assert.equal(prompt.includes("Grade 6–8 reading level where practical"), explanations);
      assert.equal(prompt.includes("roughly 15–35 words when sufficient"), explanations);
      assert.equal(prompt.includes("Longer paths mean more steps to find a value."), explanations);
      assert.equal(prompt.includes("Adding or removing values can make a tree uneven."), explanations);
      assert.equal(prompt.includes("Leave Explanation empty."), !explanations);
      assert.match(prompt, /Never give the correct answer, decisive tested fact, obvious synonyms/);
      assert.match(prompt, /Maximum 1000 characters per optional field/);
    }
    assert.ok(estimate(body) + JSON.parse(body).max_completion_tokens + 512 <= RESERVATION);
    const draft = candidates(content({}), [passage], 20, prefs).cards[0];
    assert.equal(draft.hint, hints ? hint : undefined);
    assert.equal(draft.explanation, explanations ? explanation : undefined);
  }
  const safe = candidates(content({ hint: "Queue", explanation: 45 }), [passage], 2).cards[0];
  assert.equal(safe.answer, "Queue");
  assert.equal(safe.hint, undefined);
  assert.equal(safe.explanation, undefined);
  assert.equal(candidates(content({ answers: ["Invented"] }), [passage], 2).cards.length, 0);
});

test("approved drafts keep provenance, clear old support and retain duplicate identity", () => {
  const draft = { ...card, id: "1", source: "Page 1", excerpt: "Original", duplicate: null, hint, explanation };
  const updated = submitted([draft], [{ ...draft, source: "Forged", hint: "", extra: "ignored" }])[0];
  assert.equal(updated.source, draft.source);
  assert.equal(updated.hint, "");
  assert.equal(updated.explanation, explanation);
  assert.ok(!("extra" in updated));
  assert.equal(fingerprint(updated), fingerprint(draft));
  assert.throws(() => submitted([draft], [{ ...draft, answer: "rules" }]));
  assert.throws(() => submitted([draft], [{ ...draft, hint: 3 }]));
});

test("safe snapshots only disclose authorized hints, with actual options and statements checked", () => {
  for (const renderer of [{}, { options: ["Queue", "Stack"] }, { statement: "Stack" },
    { expectedItems: ["Queue", "Stack"] }, { expectedItems: ["Queue", "Stack"], options: ["Queue\nStack"] }]) {
    const q = { ...attempt, ...renderer };
    assert.deepEqual(publicSupport(q), { hint: null, hasHint: true, explanation });
    assert.equal(publicSupport({ ...q, hintRevealed: true }).hint, hint);
  }
  assert.equal(publicSupport({ ...attempt, statement: "Stack", explanation: "Think about a stack." }).explanation, undefined);
  assert.equal(publicSupport({ ...attempt, explanation: "The statement is true." }).explanation, undefined);
  assert.deepEqual(publicSupport({ ...attempt, hint: undefined, explanation: undefined }), { hint: null, hasHint: false });
});

test("local midnight, pinned timezone, short transition day and DST", () => {
  const initial = hintPeriod(undefined, "Asia/Manila", now);
  assert.equal(hintBalance(initial, now).remaining, 10);
  assert.equal(initial.resetAt.toISOString(), "2026-12-15T16:00:00.000Z");
  initial.used = 10;
  assert.equal(hintPeriod(initial, "UTC", now).used, 10);
  assert.equal(hintPeriod(initial, initial.timezone, initial.resetAt).used, 0);
  assert.equal(hintPeriod(initial, "UTC", initial.resetAt).resetAt.toISOString(), "2026-12-17T00:00:00.000Z");
  assert.equal(hintPeriod(undefined, "America/New_York", new Date("2026-03-08T06:00Z")).resetAt.toISOString(), "2026-03-09T04:00:00.000Z");
});

test("mock serialized transactions reconcile lost responses, share the final unit and preserve authorized hints", async () => {
  const period = hintPeriod(undefined, "UTC", now);
  const receipts = new Set<string>();
  let serial = Promise.resolve();
  function reveal(id: string) {
    const operation = serial.then(() => {
      const decision = hintDecision({ ...attempt, hintRevealed: receipts.has(id) }, true, period);
      if (decision.charge) { receipts.add(id); period.used++; }
      return decision;
    });
    serial = operation.then(() => {});
    return operation;
  }
  await Promise.all(Array.from({ length: 20 }, () => reveal("session1:0")));
  assert.equal(period.used, 1);
  assert.equal((await reveal("session1:0")).charge, false);
  await Promise.all(Array.from({ length: 8 }, (_, i) => reveal("session1:" + (i + 1))));
  const final = await Promise.all([reveal("session2:0"), reveal("session3:0")]);
  assert.equal(final.filter(result => result.charge).length, 1);
  assert.equal(period.used, 10);
  assert.equal((await reveal("session1:0")).hint, hint);
  assert.equal((await reveal("session1:10")).status, 429);
});

test("invalid attempts cannot consume and source binds both writes to one authenticated transaction", () => {
  const period = hintPeriod(undefined, "UTC", now);
  for (const q of [undefined, { ...attempt, answered: true }, { ...attempt, hint: undefined }, { ...attempt, hint: "Queue" }]) {
    assert.ok(hintDecision(q, true, period).error);
  }
  assert.equal(hintDecision(attempt, false, period).status, 409);
  const route = read("app/api/quiz/[sessionId]/hint/route.ts");
  assert.match(route, /getCurrentUser\(\)[\s\S]*?userId = user\._id[\s\S]*?userId, status: "active"/);
  assert.match(route, /withRequiredTransaction\(async session[\s\S]*?QuizSession.updateOne[\s\S]*?session, timestamps: false[\s\S]*?User.updateOne[\s\S]*?session, timestamps: false/);
  assert.match(route, /index === quiz.first/);
  assert.match(route, /if \(!charged.modifiedCount\) throw/);
});

test("one disclosure pauses the original timer and completion reads separate authored content", () => {
  const ui = read("components/review/quiz-session.tsx");
  assert.match(ui, /<QuizAnswerFeedback\b[\s\S]*?Understand the concept[\s\S]*?Proposed answer[\s\S]*?Choose your answer/);
  assert.match(ui, /reading\.graded === hasResult \? reading\.open : hasResult/);
  assert.equal(ui.match(/setInterval\(/g)?.length, 1);
  assert.match(ui, /!autoNext .* explanationOpen/);
  assert.match(ui, /Auto-next paused for reading/);
  assert.match(read("components/review/quiz-completion.tsx"), /result\.explanation[\s\S]*?question\.explanation/);
  assert.match(read("lib/quiz/service.ts"), /\.\.\.publicSupport\(q\)/);
});
