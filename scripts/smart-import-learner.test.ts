import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { abandon, checkFile, generate, ImportFailure, reconnect, selectedAfterCheck, submitCards } from "../components/subjects/import/client";
import type { DraftCard, Review } from "../lib/smart-import/contract";
import { FLASHCARDS_PAGE_SIZE } from "../lib/subjects/workspace";
import { validateDraft } from "../lib/subjects/flashcard-draft";
import { paginationWindow } from "../components/ui/pagination-window";

const card = (index: number, duplicate: DraftCard["duplicate"] = null): DraftCard => ({
  id: String(index), question: `Term ${index}`, answer: "Definition", flashcardType: "standard", duplicate,
  source: "Page 1", excerpt: "Verified source",
});

const review: Review = { filename: "Física.pdf", generated: 1, duplicates: 0, skipped: 0, warnings: [], expiresAt: "2026-01-01T00:00:00.000Z", cards: [card(1)] };
const endpoint = "/api/import?job=local-test";
const pdf = new File(["text"], review.filename, { type: "application/pdf" });

test("file validation respects the raw decimal size cap and only accepts supported single-file types", () => {
  assert.equal(checkFile(pdf, 4), undefined);
  assert.equal(checkFile(new File(["text"], "Notes.DOCX"), 4), undefined);
  assert.equal(checkFile(new File([new Uint8Array(4_000_000)], "Notes.pptx"), 4), undefined);
  assert.match(checkFile(new File([new Uint8Array(4_000_001)], "Notes.pdf"), 4)!, /limit/);
  assert.match(checkFile(new File(["text"], "Notes.pdf", { type: "image/png" }), 4)!, /extension/);
  assert.match(checkFile(new File(["text"], "Notes.xls"), 4)!, /extension/);
  assert.match(checkFile(new File(["text"], "../Notes.pdf"), 4)!, /Rename/);
  assert.match(checkFile(new File([], "Notes.pdf"), 4)!, /empty/);
});

test("selection, edits and removals survive pagination and reclassification", () => {
  const cards = Array.from({ length: 22 }, (_, index) => card(index, index === 12 ? "potential" : null));
  const selected = selectedAfterCheck(cards);
  assert.equal(selected.size, 21);
  assert.equal(selected.has("12"), false);
  selected.delete("0");
  selected.add("12");
  const next = cards.slice(0, 20);
  next[8] = { ...card(8, "exact"), answer: "Edited" };
  next[15] = card(15, "potential");
  const changed = selectedAfterCheck(next, { cards, selected });
  assert.equal(changed.size, 17);
  assert.ok(changed.has("12"));
  for (const id of ["0", "8", "15", "20", "21"]) assert.ok(!changed.has(id));
  assert.equal(FLASHCARDS_PAGE_SIZE, 10);
  const { page, start, end } = paginationWindow(next.length, FLASHCARDS_PAGE_SIZE, 3);
  assert.equal(page, 2);
  assert.equal(next.slice(start, end).length, 10);
  assert.equal(next.slice(0, start)[8].answer, "Edited");
});

test("generation transmits only after consent, consumes actual split NDJSON stages and reconnects without a second POST", async t => {
  const events = ["extracting", "generating", "validating"];
  const payload = new TextEncoder().encode([...events.map(stage => JSON.stringify({ stage })), JSON.stringify({ review })].join("\n"));
  let posts = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (!init.method) {
      assert.equal(url, endpoint);
      return Response.json({ review });
    }
    posts++;
    assert.equal(url, endpoint + "&action=generate");
    assert.equal(init.body, pdf);
    const headers = new Headers(init.headers);
    assert.equal(headers.get("X-Import-Consent"), "yes");
    assert.equal(headers.get("X-File-Name"), encodeURIComponent(pdf.name));
    return new Response(new ReadableStream({ start(controller) {
      for (let i = 0; i < payload.length; i += 3) controller.enqueue(payload.slice(i, i + 3));
      controller.close();
    } }));
  });
  const stages: string[] = [];
  assert.deepEqual(await generate(endpoint, pdf, new AbortController().signal, stage => stages.push(stage)), review);
  assert.deepEqual(stages, events);
  assert.deepEqual(await reconnect(endpoint), { review });
  assert.equal(posts, 1);
});

test("a status update is never a successful result and a streamed rejection is visible", async t => {
  const queue = ['{"stage":"extracting"}\n', '{"error":"Try another document."}\n'];
  t.mock.method(globalThis, "fetch", async () => new Response(queue.shift()));
  const run = () => generate(endpoint, pdf, new AbortController().signal, () => {});
  await assert.rejects(run(), /Reconnect/);
  await assert.rejects(run(), /Try another document/);
});

test("retry sends the same selected IDs and edits without source material, preserving partial-write information", async t => {
  const sent: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (init.method === "DELETE") { assert.equal(url, endpoint); return Response.json({ ok: true }); }
    assert.equal(url, endpoint + "&action=save");
    sent.push(String(init.body));
    if (sent.length === 1) return Response.json({ error: "Retry" }, { status: 503 });
    return Response.json({ result: { saved: 1, skipped: 0, failed: 1 } });
  });
  const cards = [card(2), { ...card(9), answer: "Edited" }];
  await assert.rejects(submitCards(endpoint, "save", cards), error => error instanceof ImportFailure && error.status === 503);
  assert.deepEqual(await submitCards(endpoint, "save", cards), { saved: 1, skipped: 0, failed: 1 });
  assert.equal(sent[0], sent[1]);
  assert.match(sent[0], /Edited/);
  assert.doesNotMatch(sent[0], /excerpt|source/);
  await abandon(endpoint);
});

test("only an explicit Enumeration edit submits a validated list and source evidence stays server-owned", async t => {
  const base = { question: "What are the terms?", answer: "a, b, c", items: ["a", "b", "c"], topicId: "topic", hint: "" };
  const standard = validateDraft({ ...base, type: "standard" }, ["topic"]);
  assert.ok("payload" in standard && standard.payload.answer === "a, b, c");
  const invalid = validateDraft({ ...base, type: "items", items: ["A", "a"] }, ["topic"]);
  assert.ok("field" in invalid && invalid.field === "items");
  const result = validateDraft({ ...base, type: "items" }, ["topic"]);
  assert.ok("payload" in result);
  const { payload } = result;
  const edited = { ...card(1), flashcardType: payload.flashcardType, answer: payload.answer, question: payload.question };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, endpoint + "&action=check");
    assert.deepEqual(JSON.parse(String(init.body)), { cards: [
      { id: "1", question: base.question, answer: "a\nb\nc", flashcardType: "items" },
    ] });
    return Response.json({ cards: [edited] });
  });
  assert.deepEqual(await submitCards(endpoint, "check", [edited]), [edited]);
});

const read = (name: string) => readFileSync("components/subjects/import/" + name, "utf8");

test("shared review retains the library row and complete details, with separate removal handlers", () => {
  const review = read("review.tsx");
  const studio = read("../flashcard-studio-rows.tsx");
  assert.match(review, /PaginatedCollection items=\{cards\} pageSize=\{FLASHCARDS_PAGE_SIZE\}[\s\S]*FlashcardStudioRows cards=\{visible\}/);
  assert.match(review, /FlashcardDetailsContent card=\{view\}[\s\S]*DraftSource card=\{view\}/);
  assert.doesNotMatch(review, /onDelete|\/flashcards\/|FileText|data-answer-panel/);
  assert.match(studio, /StaggerItem as="li"[^>]*revealOnFocus preserveShownOnReconfigure[^>]*rounded-xl border border-border bg-surface p-4 sm:p-5/);
  assert.match(studio, /data-card-question.*text-\[15px\] font-semibold leading-6/);
  assert.match(studio, /data-answer-panel.*rounded-lg bg-secondary-surface p-4/);
  assert.match(studio, /parseEnumeration\(card.answer\)[\s\S]*answers.slice\(0, 3\)[\s\S]*answers.length - 3/);
  assert.equal(studio.match(/grid size-11 place-items-center/g)?.length, 3);
  assert.match(studio, /draft \? draft.onRemove\(card\) : onDelete\(card\)/);
  assert.match(studio, /disabled=\{draft.locked \|\| duplicate === "exact" \|\| draft.canSelect\?\.\(card\) === false\}/);
  assert.match(studio, /draft && card.flashcardType === "standard" && card.answer.length > MAX_QUIZ_ANSWER_LENGTH/);
  assert.match(read("../flashcard-details-content.tsx"), /parseEnumeration\(card.answer\).map/);
  assert.match(read("edit.tsx"), /validateDraft\([\s\S]*presentation="editorial"[\s\S]*paste && <label[\s\S]*aria-invalid[\s\S]*DraftSource/);
});

test("collection-wide selection exposes indeterminate state, avoids exact matches and locks Back during reconciliation", () => {
  const review = read("review.tsx");
  assert.match(review, /eligible = cards.filter\(card => card.duplicate !== "exact" && !card.supportIssue\)/);
  assert.match(review, /input.indeterminate = !all && chosen.length > 0/);
  assert.match(review, /new Set\(all \? \[\] : eligible.map\(card => card.id\)\)/);
  assert.match(review, /if \(!chosen.length \|\| savingNow.current/);
  assert.match(review, /submitCards\(url, "save", chosen\)[\s\S]*if \(result.failed\)[\s\S]*complete\(result\)/);
  assert.match(review, /disabled=\{busy \|\| frozen\} onClick=\{leave\}>Back/);
  assert.match(review, /Select all includes possible duplicates/);
});

test("learner compositions share the shell, reveal, responsive layout, accessible controls and loading geometry", () => {
  const workflow = read("smart-import.tsx");
  const page = read("workspace-page.tsx");
  assert.match(page, /Topic.findOne\(\{ _id: topicId, subjectId, userId: user\._id/);
  assert.match(page, /paste \? \{ available: true, fileMB: 0 \} : importAvailability\(\)/);
  assert.match(page, /navigation=\{<LearnerNavigation[\s\S]*skeleton=\{<WorkspaceSkeleton/);
  assert.match(workflow, /WorkspaceFrame eyebrow=[\s\S]*WorkflowSteps active=/);
  assert.match(workflow, /beforeunload[\s\S]*popstate[\s\S]*presentation="editorial"/);
  assert.match(workflow, /case "review":[\s\S]*<ReviewList review=\{screen.review\}/);
  assert.doesNotMatch(workflow, /case "complete"|Ready for your next review/);
  const layout = read("layout.ts");
  assert.doesNotMatch(layout, /max-w-\[(760|1000)px\]/);
  assert.match(layout, /readingColumn = "w-full/);
  assert.match(layout, /p-4 .*overflow-wrap:anywhere.*sm:p-6/);
  assert.match(layout, /flex-col .*@\[32rem\]:flex-row-reverse/);
  const skeleton = read("skeletons.tsx");
  for (const token of ["utility", "dropArea", "readingColumn", "LearnerPaginationSkeleton", "FLASHCARDS_PAGE_SIZE", "data-skeleton-flashcard", "rounded-xl border border-border bg-surface p-4 sm:p-5"]) assert.ok(skeleton.includes(token));
  assert.doesNotMatch(skeleton, /<(button|input|select)\b/);
  assert.match(read("upload.tsx"), /type="file"[\s\S]*disabled=\{!file \|\| !consent\}/);
});
