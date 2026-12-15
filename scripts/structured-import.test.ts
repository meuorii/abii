import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parsePaste, PASTE_CARD_LIMIT } from "../lib/smart-import/paste-parser";
import { structuredPrompt } from "../lib/smart-import/structured-prompt";

const standard = "[Question] Which structure uses FIFO? [Answer] Queue [Hint] Recall the initials. [Explanation] Structures use different access rules.";
const empty = "[Question] Which structure uses FIFO? [Answer] Queue [Hint] [Explanation]";
const list = "[Question] [ENUMERATION] Name two phases. [Answer] Solid;Gas [Hint] [Explanation]";
const parse = (text: string) => parsePaste(text, "structured");

test("strict fields preserve empty positions, original lines, code fences and technical brackets", () => {
  const result = parse("\ufeff\r\n\x60\x60\x60text\r\n  " + standard + "  \r\n\r\n" + list +
    "\r\n" + empty.replace("[Hint]", "[Hint] Recall the initials.") +
    "\r\n" + empty + " Structures use access rules.\r\n" + empty +
    "\r\n[Question] What does arr[i] represent? [Answer] Element at index i [Hint] [Explanation]\r\n\x60\x60\x60\r\n");
  assert.equal(result.error, null);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.cards.map(card => card.row), [3, 5, 6, 7, 8, 9]);
  assert.equal(result.cards[0].answer, "Queue");
  assert.equal(result.cards[0].hint, "Recall the initials.");
  assert.equal(result.cards[0].explanation, "Structures use different access rules.");
  assert.equal(result.cards[1].answer, "Solid\nGas");
  assert.equal(result.cards[2].explanation, undefined);
  assert.equal(result.cards[3].hint, undefined);
  assert.equal(result.cards[4].explanation, undefined);
  assert.equal(result.cards[5].question, "What does arr[i] represent?");
});

test("invalid lines have specific structural or content codes and never merge", () => {
  const cases = [
    ...["Question", "Answer", "Hint", "Explanation"].map(label => [empty.replace("[" + label + "]", ""), "missing-label"]),
    [empty + " [Answer] Extra", "duplicate-label"],
    [empty + " " + empty, "duplicate-label"],
    [empty.replace("[Hint] [Explanation]", "[Explanation] [Hint]"), "field-order"],
    [empty.replace("[Hint]", "[hint]"), "malformed-label"],
    [empty.replace("[Hint]", "[Hint"), "malformed-label"],
    [empty.replace("[Hint]", "[Hints]"), "unsupported-label"],
    [empty + " [Source] Text", "unsupported-label"],
    ["preface " + empty, "leading-text"],
    [empty.replace("Which structure uses FIFO?", ""), "empty-question"],
    [empty.replace("Queue", ""), "empty-answer"],
    [empty.replace("Queue", "x".repeat(5001)), "field-limit"],
    [empty.replace(" Queue", "\tQueue"), "embedded-tab"],
    [empty + " [ENUMERATION]", "enumeration-marker"],
    [list.replace("Solid;Gas", "Solid;;Gas"), "invalid-enumeration"],
  ];
  for (const [line, code] of cases) {
    assert.deepEqual(parse("\n" + line).issues.map(issue => [issue.row, issue.code]), [[2, code]], line.slice(0, 100));
  }
  assert.deepEqual(parse(empty.replace(" [Hint]", "\n[Hint]")).issues.map(issue => issue.row), [1, 2]);
  assert.equal(parse("\x60\x60\x60json\n" + empty + "\n\x60\x60\x60").cards.length, 0);
  assert.match(parse((empty + "\n").repeat(PASTE_CARD_LIMIT + 1)).error!, /Split/);
  assert.equal(parsePaste(empty.replace("[Hint]", ""), "enhanced").suggestedFormat, "structured");
  assert.equal(parsePaste(empty.replace("[Hint]", ""), "auto").suggestedFormat, "structured");
  assert.equal(parse(empty + "\nQ\tA\t\t").cards.length, 0);
  assert.equal(parse("Q\tA\nR\tB").suggestedFormat, "classic");
});

test("the representative 72 Standard and 18 Enumeration TSV rows cannot corrupt Classic answers", () => {
  const text = Array.from({ length: 90 }, (_, i) => i < 72
    ? "Which structure uses FIFO " + i + "?\tQueue\tRecall the initials.\tStructures use access rules."
    : "[ENUMERATION] Name two phases " + i + ".\tSolid;Gas\t\t").join("\n");
  for (const format of ["auto", "structured", { field: "\t", record: "\n" }] as const) {
    const result = parsePaste(text, format);
    assert.equal(result.cards.length, 0);
    assert.equal(result.suggestedFormat, "enhanced");
  }
  const enhanced = parsePaste(text, "enhanced");
  assert.equal(enhanced.cards.filter(card => card.flashcardType === "standard").length, 72);
  assert.equal(enhanced.cards.filter(card => card.flashcardType === "items").length, 18);
  assert.ok(enhanced.cards.slice(0, 72).every(card => card.answer === "Queue" && Boolean(card.hint && card.explanation)));
  assert.ok(enhanced.cards.slice(72).every(card => card.answer === "Solid\nGas"));
});

test("all preference combinations retain four labels with compatible examples and source-driven guidance", () => {
  for (const hints of [false, true]) for (const explanations of [false, true]) {
    const prompt = structuredPrompt({ hints, explanations });
    const examples = prompt.split("\n").filter(line => line.startsWith("[Question]")).join("\n");
    const parsed = parse(examples);
    assert.equal(parsed.cards.length, 3);
    assert.deepEqual(parsed.issues, []);
    assert.ok(parsed.cards.every(card => !card.supportIssue));
    assert.equal(Boolean(parsed.cards[0].hint), hints);
    assert.equal(Boolean(parsed.cards[0].explanation), explanations);
    assert.match(prompt, /Determine the number of cards from distinct learning objectives/);
    assert.match(prompt, /For importing, each batch can contain up to 100 cards/);
  }
});

test("clipboard fallback and confirmation use the same format switch, with explicit mismatch recovery", () => {
  const ui = readFileSync("components/subjects/import/paste-editor.tsx", "utf8");
  assert.match(ui, /mode !== "structured"[\s\S]*?update\(\{ mode: "structured" \}\)[\s\S]*?clipboard.writeText\(aiPrompt\)[\s\S]*?Prompt copied[\s\S]*?catch[\s\S]*?setShowPrompt\(true\)/);
  assert.match(ui, /Switch Format and Copy/);
  assert.match(ui, /change\(\{ \.\.\.draft, excludeInvalid: false/);
  assert.match(ui, /parsePaste\(preview, format\)[\s\S]*?review\(draft.text, format, draft.excludeInvalid\)/);
});
