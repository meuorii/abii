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
import { hintBalance, hintDecision, hintPeriod, publicSupport } from "@/lib/quiz/hint-policy";

const card = { question: "What data structure follows FIFO?", answer: "Queue", flashcardType: "standard" as const };
const hint = "Recall the initials of FIFO.";
const explanation = "The oldest item leaves first. The rule is about when each item was added.";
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
  assert.deepEqual(valid(draft), { ...card, topicId: "t", hint, explanation, explanationMode: "guided" });
  assert.equal(valid({ ...draft, answer: "rules" }).explanation, explanation);
  for (const field of ["hint", "explanation"] as const) {
    assert.equal(invalid({ ...draft, [field]: "x".repeat(1001) }), field);
    assert.equal(valid({ ...draft, [field]: "x".repeat(1000) })[field].length, 1000);
    assert.equal(valid({ ...draft, [field]: "   " })[field], "");
  }
});

test("direct, numeric, alias, acronym and item leaks are blocked without substring matching", () => {
  for (const [answer, text] of [["Queue", "A QUEUE."], ["12", "Try 012.00"], ["CPU", "Central processing unit"], ["Queue (line)", "Think of a line"]]) {
    assert.equal(checkSupport({ hint: text }, { ...card, answer }).issue?.field, "hint");
  }
  assert.equal(checkSupport({ hint: "Read the chair label" }, { ...card, answer: "air" }).issue, undefined);
  assert.equal(checkSupport({ hint: "Consider ice" }, { ...card, flashcardType: "items", answer: "ice\nsteam" }).issue?.field, "hint");
  assert.equal(checkSupport({ explanation: "Ice and steam are different phases." }, { ...card, flashcardType: "items", answer: "ice\nsteam" }).safe.explanation, "Ice and steam are different phases.");
  assert.equal(checkSupport({ explanation: 3 }, card).issue?.field, "explanation");
  assert.equal(checkSupport({ hint: "Think about a line" }, { ...card, aliases: ["line"] }).issue?.field, "hint");
});

test("enhanced rows preserve positions, reject extra columns and keep classic tab behavior", () => {
  const rows = ["Q\tQueue\t\t" + explanation, "Q\tQueue\t" + hint + "\t", "Q\tQueue\t\t",
    "[ENUMERATION] Which two?\tice;steam\t\t", "Q\tA", "Q\tA\t\t\t", "Q\tQueue\tQueue\t", "\tA\t\t"];
  const result = parsePaste(rows.join("\r\n"), "enhanced");
  assert.deepEqual(result.issues.map(issue => issue.row), [5, 6, 8]);
  assert.equal(result.cards.find(card => card.row === 7)?.supportIssue?.field, "hint");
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
      assert.equal(prompt.includes("one short, useful cue"), hints);
      assert.equal(prompt.includes("Keep the answer, choice, letter, final judgment and solution out of the cue"), hints);
      assert.equal(prompt.includes("Leave Hint empty."), !hints);
      assert.equal(prompt.includes("Before-answer concept guidance"), explanations);
      assert.equal(prompt.includes("teach a rule, principle or method"), explanations);
      assert.equal(prompt.includes("Leave Explanation empty."), !explanations);
      assert.match(prompt, /Maximum 1000 characters per optional field/);
    }
    assert.ok(estimate(body) + JSON.parse(body).max_completion_tokens + 512 <= RESERVATION);
    const draft = candidates(content({}), [passage], 20, prefs).cards[0];
    assert.equal(draft.hint, hints ? hint : undefined);
    assert.equal(draft.explanation, explanations ? explanation : undefined);
  }
  const safe = candidates(content({ hint: "Queue", explanation: "" }), [passage], 2).cards[0];
  assert.equal(safe.answer, "Queue");
  assert.equal(safe.supportIssue?.field, "hint");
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
  assert.equal(submitted([draft], [{ ...draft, answer: "rules" }])[0].explanation, explanation);
  assert.throws(() => submitted([draft], [{ ...draft, hint: 3 }]));
});

test("historical Hint validation and usage restore current-attempt authorization and retry behavior", () => {
  const now = new Date("2026-12-15T15:59:59Z");
  const period = hintPeriod(undefined, "Asia/Manila", now);
  assert.equal(period.resetAt.toISOString(), "2026-12-15T16:00:00.000Z");
  assert.equal(hintBalance(period, now).remaining, 10);
  const attempt = { prompt: card.question, expectedAnswer: card.answer, hint };
  assert.equal(hintDecision(attempt, false, period).status, 409);
  assert.equal(hintDecision({ ...attempt, answered: true }, true, period).status, 409);
  assert.equal(hintDecision({ ...attempt, hint: "Choose option B." }, true, period).status, 404);
  assert.equal(hintDecision(attempt, true, period).charge, true);
  period.used = 10;
  assert.equal(hintDecision(attempt, true, period).status, 429);
  assert.equal(hintDecision({ ...attempt, hintRevealed: true }, true, period).charge, false);
  assert.equal(publicSupport({ ...attempt, hintRevealed: true }, false).hint, null);
  assert.equal(publicSupport({ ...attempt, hintRevealed: true }, true).hint, hint);
  assert.equal(publicSupport(attempt, true).hint, null);
  assert.equal(hintPeriod(period, "UTC", now).used, 10);
  assert.equal(hintPeriod(period, "Asia/Manila", period.resetAt).used, 0);

  const route = read("app/api/quiz/[sessionId]/hint/route.ts");
  assert.match(route, /getCurrentUser\(\)[\s\S]*?userId, status: "active"/);
  assert.match(route, /\$\$q\.answered/);
  assert.match(route, /withRequiredTransaction\(async session[\s\S]*?QuizSession.updateOne[\s\S]*?hintRevealed[\s\S]*?User.updateOne[\s\S]*?session, timestamps: false/);
});

test("disclosure stays independent of the auto-next timer and completion reads authored content", () => {
  const ui = read("components/review/quiz-session.tsx");
  assert.match(ui, /<QuizAnswerFeedback\b[\s\S]*?Understand the concept[\s\S]*?Proposed answer[\s\S]*?Choose your answer/);
  assert.match(ui, /reading\.graded === hasResult \? reading\.open : hasResult/);
  assert.equal(ui.match(/setInterval\(/g)?.length, 1);
  const timer = ui.slice(ui.indexOf("// Auto-next:"), ui.indexOf("  useEffect(() => {", ui.indexOf("// Auto-next:")));
  assert.doesNotMatch(timer, /explanationOpen|setReading|\breading\b/);
  assert.match(timer, /!autoNext \|\| !hasResult \|\| summary \|\| exitConfirm \|\| busy \|\| error \|\| currentSession\.status !== "active"/);
  assert.match(timer, /let remaining = autoDelay[\s\S]*?activeAttempt\.current !== attempt[\s\S]*?clearInterval\(timer\)[\s\S]*?nextRef\.current\(\)/);
  assert.match(timer, /return \(\) => clearInterval\(timer\)/);
  assert.match(ui, /result\?\.correct \? autoSeconds : autoSeconds \* 2/);
  assert.doesNotMatch(ui, /Auto-next paused for reading/);
  assert.match(ui, /aria-expanded=\{explanationOpen\} aria-controls="concept-copy"[\s\S]*?setReading\(\{ attempt, graded: hasResult, open: !explanationOpen \}\)[\s\S]*?hidden=\{!explanationOpen\}/);
  assert.match(read("components/review/quiz-completion.tsx"), /result\.gradedExplanation[\s\S]*?result\.explanation[\s\S]*?\{explanation\}/);
  assert.match(ui, /const explanation = result\?\.gradedExplanation \?\? question\?\.explanation/);
  assert.match(ui, /hints\.isRevealing\(\) \|\| result/);
  assert.match(ui, /Show Hint/);
});
