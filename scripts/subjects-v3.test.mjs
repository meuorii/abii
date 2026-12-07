
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileFunction } from "node:vm";
import ts from "typescript";
import { watchDashboardArtwork } from "../components/dashboard/dashboard-artwork.ts";
import { paginationWindow } from "../components/ui/pagination-window.ts";
import { createDraft, validateDraft } from "../lib/subjects/flashcard-draft.ts";
import { FLASHCARDS_PAGE_SIZE, MATERIALS_PAGE_SIZE, flashcardCollectionHref, flashcardEditorHref, resetCollectionPage, searchSubjects } from "../lib/subjects/workspace.ts";
import { ENUM_MAX_ITEMS, MAX_ENUM_ITEM_LENGTH } from "../lib/quiz/config.ts";
import { normalizeText } from "../lib/quiz/normalize.ts";

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const routes = "app/(authenticated)/subjects/";

test("the active Subjects workspace reads all owned subjects and subject-wide topics", () => {
  assert.match(source(routes + "page.tsx"), /listWorkspaceSubjects\(user\._id\)/);
  assert.match(source(routes + "[subjectId]/page.tsx"), /listTopics\(String\(user\._id\), id\)/);
  assert.doesNotMatch(source(routes + "[subjectId]/page.tsx"), /getSubjectMastery/);
});

test("legacy topic folder checks the owner and subject before redirecting", () => {
  const route = source(routes + "[subjectId]/folders/[folderId]/page.tsx");
  assert.match(route, /Folder\.exists\(\{ _id: folderId, subjectId: subject\._id, userId: user\._id \}\)/);
  assert.match(route, /redirect\(`\/subjects\/\$\{subject\._id\}\?tab=topics`\)/);
});

test("flashcard authoring has dedicated authenticated routes and one divided writing canvas", () => {
  for (const page of ["new", "[flashcardId]/edit"]) {
    assert.match(source(routes + "[subjectId]/flashcards/" + page + "/page.tsx"), /FlashcardEditorPage/);
  }
  const editor = source("components/subjects/flashcard-editor.tsx");
  assert.match(source("components/subjects/workspace-layout.ts"), /divide-y.*@\[36rem\]:divide-x.*@\[36rem\]:divide-y-0/);
  assert.match(editor, /beforeunload/);
});



function loadWithMocks(path, mocks) {
  const { outputText } = ts.transpileModule(source(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  compileFunction(outputText, ["exports", "require"])(exports, specifier => {
    assert.ok(Object.hasOwn(mocks, specifier), `Unmocked dependency ${specifier}`);
    return mocks[specifier];
  });
  return exports;
}

const subjectId = "a".repeat(24);
const folderId = "b".repeat(24);
const userId = "c".repeat(24);
const topicId = "d".repeat(24);

test("legacy topic folder matches both owners and provides the authorized Topics redirect", async () => {
  const calls = [];
  let user = { _id: userId };
  let subject = { _id: subjectId };
  let folder = true;
  const { default: page } = loadWithMocks(routes + "[subjectId]/folders/[folderId]/page.tsx", {
    mongoose: { isValidObjectId: id => /^[a-f\d]{24}$/.test(id) },
    "next/navigation": {
      redirect: href => { throw Error(href); },
      notFound: () => { throw Error("not-found"); },
    },
    "@/lib/auth/session": { getCurrentUser: async () => user },
    "@/lib/mongodb": { connectToDatabase: async () => { calls.push("connect"); } },
    "@/models/Subject": { Subject: { findOne: scope => {
      calls.push(scope);
      return { select: () => ({ lean: async () => subject }) };
    } } },
    "@/models/Folder": { Folder: { exists: async scope => { calls.push(scope); return folder; } } },
  });
  const visit = (id = folderId) => page({ params: Promise.resolve({ subjectId, folderId: id }) });
  await assert.rejects(visit(), { message: `/subjects/${subjectId}?tab=topics` });
  assert.deepEqual(calls.splice(0), ["connect", { _id: subjectId, userId }, { _id: folderId, subjectId, userId }]);
  folder = false;
  await assert.rejects(visit(), { message: "not-found" });
  assert.equal(calls.splice(0).length, 3);
  await assert.rejects(visit("unfiled"), { message: `/subjects/${subjectId}?tab=topics` });
  assert.deepEqual(calls.splice(0), ["connect", { _id: subjectId, userId }]);
  await assert.rejects(visit("invalid"), { message: "not-found" });
  assert.deepEqual(calls, []);
  subject = null;
  await assert.rejects(visit(), { message: "not-found" });
  assert.deepEqual(calls.splice(0), ["connect", { _id: subjectId, userId }]);
  user = null;
  await assert.rejects(visit(), { message: "/login" });
  assert.deepEqual(calls, []);
});

test("subject-wide topic retrieval returns legacy folder topics and unfiled topics once each", async () => {
  class ObjectId {
    constructor(id) { this.id = id; }
    toString() { return this.id; }
  }
  const now = new Date("2026-12-07T00:00:00Z");
  const rows = [
    { _id: new ObjectId(topicId), subjectId, folderId, name: "Legacy folder topic", position: 0, createdAt: now, updatedAt: now },
    { _id: new ObjectId("e".repeat(24)), subjectId, name: "Unfiled topic", position: 1, createdAt: now, updatedAt: now },
  ];
  const { listTopics } = loadWithMocks("lib/topics/service.ts", {
    "server-only": {},
    mongoose: { Types: { ObjectId } },
    "../../models/Subject": { Subject: { exists: scope => {
      assert.deepEqual(scope, { _id: new ObjectId(subjectId), userId: new ObjectId(userId) });
      return { session: async () => true };
    } } },
    "../../models/Topic": { Topic: { find: scope => {
      assert.deepEqual(scope, { subjectId: new ObjectId(subjectId), userId: new ObjectId(userId) });
      return { sort: () => ({ lean: async () => rows }) };
    } } },
    "../../models/Flashcard": { Flashcard: { aggregate: async () => [{ _id: new ObjectId(topicId), count: 2 }] } },
    "../../models/Folder": {},
    "./validation": { objectId: id => id },
  });
  assert.deepEqual((await listTopics(userId, subjectId)).map(row => [row.name, row.folderId, row.flashcardCount]), [
    ["Legacy folder topic", folderId, 2],
    ["Unfiled topic", null, 0],
  ]);
  const form = source("components/subjects/topics-section.tsx");
  assert.match(form, /JSON.stringify\(\{ name: trimmed, description: description.trim\(\) \}\)/);
  assert.match(source("lib/topics/service.ts"), /if \(input.folderId !== undefined\) topic.folderId =/);
});

test("all-subject search includes filed and unfiled subjects before applying folder filters", () => {
  const subject = (id, name, subjectFolderId) => ({ id, name, subjectFolderId, topicCount: 0, flashcardCount: 0 });
  const rows = [subject("1", "Zoology", folderId), subject("2", "Algebra", null), subject("3", "Physics", folderId)];
  const ids = (query, folder, descending = false) => searchSubjects(rows, query, folder, descending).map(row => row.id);
  assert.deepEqual(ids("", "all"), ["2", "3", "1"]);
  assert.deepEqual(ids("", folderId, true), ["1", "3"]);
  assert.deepEqual(ids("", "none"), ["2"]);
  assert.deepEqual(ids(" PHYS ", "all"), ["3"]);
});

test("six-item material pages and ten-item flashcard pages reset criteria and clamp after mutations", () => {
  for (const size of [MATERIALS_PAGE_SIZE, FLASHCARDS_PAGE_SIZE]) {
    assert.deepEqual(paginationWindow(size, size, 1), { page: 1, pageCount: 1, start: 0, end: size });
    assert.deepEqual(paginationWindow(size + 1, size, 2), { page: 2, pageCount: 2, start: size, end: size + 1 });
    assert.deepEqual(paginationWindow(0, size, 2), { page: 1, pageCount: 1, start: 0, end: 0 });
    assert.equal(paginationWindow(size, size, 2).page, 1);
  }
  assert.equal(MATERIALS_PAGE_SIZE, 6);
  assert.equal(FLASHCARDS_PAGE_SIZE, 10);
  assert.deepEqual(resetCollectionPage({ sort: "name", page: 5 }), { sort: "name", page: 1 });
  assert.match(source("components/ui/paginated-collection.tsx"), /pageCount > 1 && <LearnerPagination/);
  assert.match(source("components/subjects/workspace-controls.tsx"), /scrollIntoView\(\{ block: "start"/);
});

test("editor return paths are generated from subject and validated topic identifiers", () => {
  assert.equal(flashcardCollectionHref(subjectId), `/subjects/${subjectId}?tab=flashcards`);
  assert.equal(flashcardCollectionHref(subjectId, topicId), `/subjects/${subjectId}/topics/${topicId}`);
  assert.equal(flashcardEditorHref(subjectId, topicId, "card"), `/subjects/${subjectId}/flashcards/card/edit?topicId=${topicId}`);
  assert.equal(flashcardEditorHref(subjectId), `/subjects/${subjectId}/flashcards/new`);
  const loader = source("components/subjects/flashcard-editor-page.tsx");
  assert.match(loader, /Flashcard.findOne\(\{ \.\.\.scope, _id: flashcardId \}/);
  assert.match(loader, /String\(card.topicId\) !== lockedTopic.id/);
});

test("draft keeps both answer types and validates topic, required fields and enumeration boundaries", () => {
  const base = createDraft(undefined, topicId);
  assert.equal(validateDraft(base, []).field, "topic");
  assert.equal(validateDraft(base, [topicId]).field, "question");
  const draft = { ...base, question: " List these ", answer: "A standard draft", hint: "Keep the clue", items: ["Alpha", "Beta"] };
  assert.equal(validateDraft(draft, [topicId]).payload.answer, "A standard draft");
  assert.deepEqual(validateDraft({ ...draft, type: "items" }, [topicId]).payload,
    { flashcardType: "items", question: "List these", answer: "Alpha\nBeta", topicId, hint: "Keep the clue" });
  assert.equal(draft.answer, "A standard draft");
  for (const items of [["One"], ["Alpha", " alpha "], ["One", "Two, Three"], ["", "Beta"], ["A".repeat(MAX_ENUM_ITEM_LENGTH + 1), "Beta"],
    Array.from({ length: ENUM_MAX_ITEMS + 1 }, (_, i) => `item ${i}`), Array.from({ length: 4 }, (_, i) => `${i}${"a".repeat(100)}`)]) {
    assert.equal(validateDraft({ ...draft, type: "items", items }, [topicId]).field, "items");
  }
  assert.ok(validateDraft({ ...draft, type: "items", items: Array.from({ length: ENUM_MAX_ITEMS }, (_, i) => `item ${i}`) }, [topicId]).payload);
});

test("hint-only, topic-only and formatting-preserving legacy edits keep the mastery comparison stable", () => {
  const initial = { id: "card", topicId, topicName: "Topic", flashcardType: "items", question: "Question?", answer: "1. Alpha; 2. Beta", hint: "" };
  const draft = createDraft(initial);
  const changed = validateDraft({ ...draft, hint: "A clue", topicId: "next-topic" }, ["next-topic"], initial).payload;
  assert.equal(changed.answer, initial.answer);
  const edited = validateDraft({ ...draft, items: ["Alpha", "Gamma"] }, [topicId], initial).payload;
  assert.notEqual(normalizeText(edited.answer), normalizeText(initial.answer));
  const patch = source("app/api/subjects/[subjectId]/flashcards/[flashcardId]/route.ts");
  assert.match(patch, /materialChanged = normalizeText\(current.question\).*normalizeText\(current.answer\).*current.flashcardType !== type/);
  assert.match(patch, /if \(materialChanged\) \{\s*await ReviewRecord.deleteMany/);
});

test("legacy list setting stays writable while Subjects use fixed responsive grids", () => {
  assert.doesNotMatch(source("components/settings/settings-client.tsx"), /Preferred subject layout|layoutChoices/);
  assert.match(source("app/api/settings/route.ts"), /subjectLayout !== "grid" && subjectLayout !== "list"/);
  assert.doesNotMatch(source(routes + "page.tsx"), /subjectLayout/);
  const layout = source("components/subjects/workspace-layout.ts");
  assert.match(layout, /topics: "grid grid-cols-1.*grid-cols-2.*grid-cols-3/);
  assert.match(layout, /subjects: "grid grid-cols-1.*34rem.*grid-cols-2/);
  assert.match(source("components/subjects/workspace-cards.tsx"), /flex items-center justify-between gap-1 border-t/);
});

test("artwork settling handles cached and failed images without requiring a browser", () => {
  const cached = new EventTarget();
  cached.complete = true;
  cached.naturalWidth = 200;
  const states = [];
  watchDashboardArtwork(cached, state => states.push(state))();
  const pending = new EventTarget();
  const cleanup = watchDashboardArtwork(pending, state => states.push(state));
  pending.dispatchEvent(new Event("error"));
  cleanup();
  pending.dispatchEvent(new Event("load"));
  watchDashboardArtwork(null, state => states.push(state));
  assert.deepEqual(states, ["ready", "failed", "failed"]);
  const frame = source("components/subjects/workspace-frame.tsx");
  assert.match(frame, /if \(settled\) return;/);
  assert.match(frame, /setTimeout\(\(\) => finish\("failed"\)/);
  assert.match(frame, /ready && <div className="@container/);
  const motion = source("components/motion/scroll-reveal.tsx");
  assert.match(motion, /reduceMotion \|\| typeof IntersectionObserver === "undefined"/);
  assert.match(motion, /stagger: 0.12/);
  assert.match(motion, /Math.min\(index % 3, 2\)/);
});
