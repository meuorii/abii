import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parsePaste, PASTE_BYTE_LIMIT, PASTE_CARD_LIMIT, PASTE_ROW_LIMIT } from "@/lib/smart-import/paste-parser";
import { preparePaste } from "@/lib/smart-import/paste";
import { submitted } from "@/lib/smart-import/cards";
import { ENUM_MAX_ITEMS, MAX_ENUM_ANSWER_LENGTH, MAX_ENUM_ITEM_LENGTH } from "@/lib/quiz/config";
import { buildQuestionForCard, isEligible, prepareCard } from "@/lib/quiz/builder";
import { Flashcard } from "@/models/Flashcard";
import { Topic } from "@/models/Topic";
import { Subject } from "@/models/Subject";
import { SmartImport, ImportCounter, type ImportJob, type JobKey } from "@/models/SmartImport";

const fence = "```";
const csv = { field: ",", record: "\n" };

test("tab/newline wins over punctuation, preserving Unicode, extra tabs and original fenced row numbers", () => {
  const text = "\ufeff" + fence + "text\r\n" + "言葉\tRío, water; β\t🦦\r\nΩ\tOne|Two\r\n" + fence + "\r\n";
  const result = parsePaste(text);
  assert.equal(result.error, null);
  assert.deepEqual(result.detected, { field: "\t", record: "\n" });
  assert.deepEqual(result.cards, [
    { row: 2, question: "言葉", answer: "Río, water; β\t🦦", flashcardType: "standard" },
    { row: 3, question: "Ω", answer: "One|Two", flashcardType: "standard" },
  ]);
  for (const input of [text + text, text.replace("text", "js"), text + "More", fence + "\nA\tB"]) {
    assert.match(parsePaste(input).error!, /code block/);
  }
});

test("literal separators handle pipes, semicolons, metacharacters and delimiters inside the answer", () => {
  assert.deepEqual(parsePaste("A|B;C|D").cards.map(card => card.answer), ["B", "D"]);
  assert.deepEqual(parsePaste("A\tB;C\tD", { field: "\t", record: ";" }).cards.map(card => card.answer), ["B", "D"]);
  const format = { field: ".*", record: "💡" };
  const result = parsePaste("α.*a.*b💡β.*c,d;f", format);
  assert.deepEqual(result.cards, [
    { row: 1, question: "α", answer: "a.*b", flashcardType: "standard" },
    { row: 2, question: "β", answer: "c,d;f", flashcardType: "standard" },
  ]);
  assert.equal(parsePaste("Q\t<script>doNothing()</script>").cards[0].answer, "<script>doNothing()</script>");
});

test("quoted CSV preserves escaped quotes and commas, malformed fields require correction or exclusion", () => {
  const result = parsePaste('"A, B","A ""pair"", yes"\nOne,two\n"unclosed,three\nX,Y,Z', csv);
  assert.deepEqual(result.cards[0], { row: 1, question: "A, B", answer: 'A "pair", yes', flashcardType: "standard" });
  assert.deepEqual(result.issues.map(i => i.row), [3, 4]);
  assert.equal(parsePaste('Q,"a;b";Q2,c', { field: ",", record: ";" }).cards[0].answer, "a;b");
  assert.equal(parsePaste("A,B\nC,D").cards.length, 2);
  assert.equal(parsePaste('"A","B"').cards[0].answer, "B");
  assert.equal(parsePaste('A,"x,y"').cards[0].answer, "x,y");
  assert.match(parsePaste("This is prose, with an ordinary comma.").error!, /ambiguous/);
  assert.match(parsePaste("Paris, the city.\nLisbon, another city.").error!, /ambiguous/);
  assert.match(parsePaste("A|B,C\nC|D,E").error!, /ambiguous/);
  assert.equal(parsePaste("A,B", csv).cards.length, 1);
});

test("mixed copied rows retain source lines and parse only the exact question prefix as Enumeration", () => {
  const text = [fence + "text", "What converts light into chemical energy?\tPhotosynthesis",
    "[ENUMERATION] What are the three common states of matter?\t Solid ; Liquid ; Gas ",
    "What is the label?\t[ENUMERATION]; tag, example", "[enumeration] Literal heading\ta;b", fence].join("\r\n");
  const result = parsePaste(text);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.cards.map(({ row, flashcardType, answer }) => [row, flashcardType, answer]), [
    [2, "standard", "Photosynthesis"], [3, "items", "Solid\nLiquid\nGas"],
    [4, "standard", "[ENUMERATION]; tag, example"], [5, "standard", "a;b"],
  ]);
  assert.equal(result.cards[1].question, "What are the three common states of matter?");
  assert.deepEqual(parsePaste(text, { field: "\t", record: "\n" }), result);
});

test("invalid Enumeration rows cannot silently lose items or downgrade to Standard", () => {
  const prefix = "[ENUMERATION] Name the members.\t";
  const valid = "a".repeat(MAX_ENUM_ITEM_LENGTH) + ";" + "b".repeat(MAX_ENUM_ITEM_LENGTH) + ";" +
    "c".repeat(MAX_ENUM_ITEM_LENGTH) + ";" + "d".repeat(MAX_ENUM_ANSWER_LENGTH - 3 * MAX_ENUM_ITEM_LENGTH - 3);
  assert.equal(parsePaste(prefix + valid).cards[0].answer.length, MAX_ENUM_ANSWER_LENGTH);
  const invalid = ["solo", "", "α; Α", "Cafe\u0301;Café", "a;;b", "a;b;", "a,b;c", "a;\tb",
    "a;b\t", "1. a;2. b", "a".repeat(MAX_ENUM_ITEM_LENGTH + 1) + ";b", valid + "d",
    Array.from({ length: ENUM_MAX_ITEMS + 1 }, (_, i) => "Item " + i).join(";")];
  const rows = [...invalid.map(answer => prefix + answer), "[ENUMERATION]\ta;b", "[ENUMERATION] Where are the tabs?"];
  const result = parsePaste("Q\tA\n" + rows.join("\n"));
  assert.deepEqual(result.cards.map(card => card.flashcardType), ["standard"]);
  assert.deepEqual(result.issues.map(issue => issue.row), rows.map((_, index) => index + 2));
});

test("separators that can fragment a marked row are rejected before preparing any cards", () => {
  assert.match(parsePaste("[ENUMERATION] Name two.\ta;b;Q\tA", { field: "\t", record: ";" }).error!, /Tab \+ New line/);
  assert.match(parsePaste("Q\tA~[ENUMERATION] Name two.\ta;b", { field: "\t", record: "~" }).error!, /Tab \+ New line/);
  assert.match(parsePaste('"[ENUMERATION] Name two.","a;b"', csv).error!, /Tab \+ New line/);
  assert.deepEqual(parsePaste("Q\tA;Q2\tB", { field: "\t", record: ";" }).cards.map(card => card.answer), ["A", "B"]);
});

test("missing fields, blank lines, unrecognized formats and invalid separator pairs are actionable", () => {
  const result = parsePaste("Q\tA\nNo delimiter\n\tanswer\nquestion\t\n\nQ2\tA2\n");
  assert.deepEqual(result.cards.map(card => card.row), [1, 6]);
  assert.deepEqual(result.issues.map(issue => issue.row), [2, 3, 4, 5]);
  assert.match(result.issues[0].message, /separator/);
  assert.match(result.issues[1].message, /question/);
  assert.match(result.issues[2].message, /answer/);
  assert.match(parsePaste("").error!, /Paste/);
  assert.match(parsePaste(" \t\n").error!, /whitespace/);
  assert.match(parsePaste("Some ordinary prose.").error!, /not recognized/);
  for (const [field, record] of [["", "|"], [",", ""], [";", ";"], ["*", "***"], [" ", ";"], ["#".repeat(17), "\n"], ["\r", "\n"]]) {
    assert.match(parsePaste("Q\tA", { field, record }).error!, /separators/);
  }
});

test("byte, row, card and schema boundaries block excess without clipping records", () => {
  const max = "漢".repeat(2000) + "\t" + "字".repeat(5000);
  assert.equal(parsePaste((max + "\n").repeat(PASTE_CARD_LIMIT)).cards.length, PASTE_CARD_LIMIT);
  assert.equal(parsePaste("A" + max).issues.length, 1);
  assert.equal(parsePaste(max + "B").issues.length, 1);
  assert.match(parsePaste("Q\tA\n".repeat(PASTE_CARD_LIMIT + 1)).error!, /100/);
  assert.match(parsePaste("Q\tA\n" + "bad\n".repeat(PASTE_ROW_LIMIT)).error!, /200/);
  assert.match(parsePaste("Q\t" + "漢".repeat(Math.ceil(PASTE_BYTE_LIMIT / 3))).error!, /MB/);
});

const key: JobKey = { _id: "local", userId: "owner", subjectId: "subject", topicId: "topic" };
const payload = { text: "Q\tone,two;three\nBad entry\nQ\tother\nQ\tother\nAlready\tOwned\n" +
  "[ENUMERATION] What are the two phases?\tSolid;Gas\n[ENUMERATION] What are the two phases?\tGas;Solid\n[ENUMERATION] Broken\tone;;two",
  format: "auto", excludeInvalid: true };

test("server uses Structured preview data and retains optional-field repairs in the owned review", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("No provider request"));
  t.mock.method(Flashcard, "find", () => ({
    select() { return this; }, maxTimeMS() { return this; }, lean() { return { cursor: () => [] }; },
  }));
  t.mock.method(Topic, "exists", () => true);
  t.mock.method(Subject, "exists", () => true);
  const write = t.mock.method(SmartImport, "create", () => ({}));
  const text = "[Question] What data structure uses FIFO? [Answer] Queue [Hint] Queue [Explanation] Structures follow access rules.";
  const preview = parsePaste(text, "structured").cards[0];
  const review = await preparePaste(key, { text, format: "structured", excludeInvalid: false });
  assert.equal(write.mock.callCount(), 1);
  const [card] = review.cards;
  for (const field of ["question", "answer", "hint", "explanation", "supportIssue"] as const) {
    assert.deepEqual(card[field], preview[field]);
  }
  assert.throws(() => submitted(review.cards, [card], true));
  assert.deepEqual(submitted(review.cards, [card], true, true), [card]);
  const [fixed] = submitted(review.cards, [{ ...card, hint: "" }], true);
  assert.equal(fixed.supportIssue, undefined);
  assert.equal(fixed.hint, "");
  assert.equal(fixed.explanation, card.explanation);
});

test("paste validation ignores no malformed entry and refuses forged fields or policies", async () => {
  for (const patch of [{ excludeInvalid: false }, { excludeInvalid: "yes" }, { format: { field: 1, record: "\n" } },
    { format: { field: "", record: ";" } }, { cards: [] }, { userId: "victim" }, { text: "Q\t" + "x".repeat(5001) },
    { text: "A\tB\n".repeat(101) }, { text: "" }]) {
    await assert.rejects(preparePaste(key, { ...payload, ...patch }), { status: 400 });
  }
});

test("server prepares an owned temporary review while AI is off, without quotas, raw input, or permanent writes", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("No provider request"));
  t.mock.method(ImportCounter, "updateOne", () => assert.fail("No quota consumed"));
  t.mock.method(Flashcard, "insertMany", () => assert.fail("No automatic saving"));
  t.mock.method(Flashcard, "find", (scope: Partial<JobKey>) => {
    assert.deepEqual(scope, { userId: key.userId, subjectId: key.subjectId, topicId: key.topicId });
    return {
      select() { return this; }, maxTimeMS() { return this; },
      lean() { return { cursor: () => [{ question: "Already", answer: "Owned", flashcardType: "standard" }] }; },
    };
  });
  t.mock.method(Topic, "exists", (filter: JobKey) => filter.userId === key.userId && filter._id === key.topicId);
  t.mock.method(Subject, "exists", (filter: JobKey) => filter.userId === key.userId && filter._id === key.subjectId);
  let created = 0;
  t.mock.method(SmartImport, "create", (job: ImportJob) => {
    if (created++) throw Object.assign(new Error("collision"), { code: 11000 });
    assert.equal(job.state, "review");
    assert.equal(job.attempted, undefined);
    assert.equal(job.generated, undefined);
    assert.equal(job._id, key._id);
    assert.ok(+job.expiresAt > Date.now());
    assert.ok(+job.expiresAt <= Date.now() + 86_400_000);
    assert.doesNotMatch(JSON.stringify(job), /Bad entry|Already|excludeInvalid/);
  });
  const review = await preparePaste(key, payload);
  assert.equal(review.paste, true);
  assert.equal(review.skipped, 2);
  assert.equal(review.duplicates, 3);
  assert.deepEqual(review.cards.map(card => card.duplicate), [null, "potential", null]);
  assert.equal(review.cards[1].source, "Pasted row 3");
  assert.equal(review.cards[0].flashcardType, "standard");
  assert.equal(review.cards[0].answer, "one,two;three");
  const list = review.cards[2];
  assert.equal(list.source, "Pasted row 6");
  assert.equal(list.flashcardType, "items");
  assert.equal(list.answer, "Solid\nGas");
  const prepared = prepareCard({ ...list, _id: list.id, subjectId: key.subjectId });
  const other = prepareCard({ _id: "other", subjectId: key.subjectId, question: "Name a fluid", answer: "Liquid" });
  for (const mode of ["identification", "multiple-choice"] as const) {
    assert.equal(isEligible(prepared, mode, [prepared, other]), true);
    const question = buildQuestionForCard(prepared, [prepared, other], mode);
    assert.equal(question?.type, "enumeration-" + mode);
    assert.deepEqual(question.expectedItems, ["Solid", "Gas"]);
  }
  const change = { ...review.cards[0], answer: "one\ntwo", flashcardType: "items", source: "forged" };
  assert.equal(submitted(review.cards, [change], review.paste)[0].source, "Pasted row 1");
  assert.equal(submitted(review.cards, [change], review.paste)[0].flashcardType, "items");
  assert.equal(submitted(review.cards, [change])[0].flashcardType, "standard");
  for (const patch of [{ flashcardType: "quiz" }, { answer: "one" }, { id: "alien" }, { answer: "a\na" }]) {
    assert.throws(() => submitted(review.cards, [{ ...change, ...patch }], review.paste));
  }
  await assert.rejects(preparePaste(key, payload), { status: 409 });
  t.mock.method(Topic, "exists", () => false);
  await assert.rejects(preparePaste(key, payload), { status: 404 });
});

test("paste route sits behind the same trusted origin, verified session and ownership checks as file imports", () => {
  const route = readFileSync("app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts", "utf8");
  assert.match(route, /!trustedOrigin\(request\)[\s\S]*await getCurrentUser\(\)[\s\S]*await requireDestination\(key\)[\s\S]*await preparePaste\(key, body\)/);
  assert.match(route, /"import-paste"/);
  assert.match(route, /await boundedBytes\(request, 3_800_000/);
  assert.doesNotMatch(readFileSync("lib/smart-import/quota.ts", "utf8"), /reserveCall|providerLimits/);
});
