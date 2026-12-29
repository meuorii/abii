
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileFunction } from "node:vm";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import ts from "typescript";
import { watchDashboardArtwork } from "../components/dashboard/dashboard-artwork.ts";
import { paginationWindow } from "../components/ui/pagination-window.ts";
import { collectionGrid, materialCard, materialCardAction, materialCardFooter } from "../components/subjects/workspace-layout.ts";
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
    "../../models/QuizSession": {},
    "../../models/ReviewRecord": {},
    "../../models/SmartImport": {},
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

test("eight-item material pages and ten-item flashcard pages reset criteria and clamp after mutations", () => {
  for (const size of [MATERIALS_PAGE_SIZE, FLASHCARDS_PAGE_SIZE]) {
    assert.deepEqual(paginationWindow(size, size, 1), { page: 1, pageCount: 1, start: 0, end: size });
    assert.deepEqual(paginationWindow(size + 1, size, 2), { page: 2, pageCount: 2, start: size, end: size + 1 });
    assert.deepEqual(paginationWindow(0, size, 2), { page: 1, pageCount: 1, start: 0, end: 0 });
    assert.equal(paginationWindow(size, size, 2).page, 1);
  }
  assert.equal(MATERIALS_PAGE_SIZE, 8);
  assert.equal(FLASHCARDS_PAGE_SIZE, 10);
  assert.deepEqual(resetCollectionPage({ sort: "name", page: 5 }), { sort: "name", page: 1 });
  assert.match(source("components/ui/paginated-collection.tsx"), /pageCount > 1 && <LearnerPagination/);
  assert.match(source("components/subjects/workspace-controls.tsx"), /scrollIntoView\(\{ block: "start"/);
  for (const [file, family] of [["subject-folders-overview", "folders"], ["study-library", "subjects"], ["topics-section", "topics"]]) {
    const consumer = source(`components/subjects/${file}.tsx`);
    assert.match(consumer, /pageSize=\{MATERIALS_PAGE_SIZE\}/);
    assert.ok(consumer.includes(`collectionGrid.${family}`));
  }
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
    { flashcardType: "items", question: "List these", answer: "Alpha\nBeta", topicId, hint: "Keep the clue", explanation: "" });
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
});

test("full-width material grids keep explicit equal tracks for sparse collections", () => {
  for (const [family, classes] of Object.entries(collectionGrid)) {
    const tracks = [...classes.matchAll(/(?:@\[([\d.]+)rem\]:)?grid-cols-(\d+)/g)]
      .map(([, width, columns]) => [Number(width ?? 0) * 16, Number(columns)]);
    for (const [width, expected] of [[288, 1], [368, family === "subjects" ? 1 : 2], [720, 2], [1008, 3], [1320, 4]]) {
      assert.equal(tracks.filter(([start]) => start <= width).at(-1)?.[1], expected, `${family} at ${width}px`);
    }
    assert.doesNotMatch(classes, /auto-fit|auto-fill|max-w|grid-flow-col/);
    assert.match(classes, /gap-3.*gap-5.*gap-6/);
  }
});

test("the opaque folder pocket overlays both papers in live and loading cards", () => {
  const frames = source("components/subjects/workspace-card-frames.tsx");
  const folder = frames.slice(frames.indexOf("export function FolderCardFrame"), frames.indexOf("export function TopicDeck"));
  assert.match(folder, /relative isolate/);
  assert.match(folder, /data-folder-papers[\s\S]*?z-0[\s\S]*?overflow-hidden[\s\S]*?<rect[\s\S]*?<rect[\s\S]*?data-folder-pocket[\s\S]*?z-10[\s\S]*?bg-secondary-surface[\s\S]*?fill-secondary-surface[\s\S]*?data-folder-content[\s\S]*?z-30/);
  assert.doesNotMatch(folder, /bg-secondary-surface\/|fill-secondary-surface\/|opacity-/);
  const pocketStarts = [...folder.matchAll(/grid-rows-\[([\d.]+)rem_1fr\]/g)].map(([, rem]) => Number(rem) * 16);
  const [, viewHeight, classes] = folder.match(/viewBox="0 0 224 (\d+)"[^>]+className="([^"]+)"/);
  const imageHeights = [...classes.matchAll(/\bh-(\d+)/g)].map(([, spacing]) => Number(spacing) * 4);
  const [defaultTop, compactTop] = [...classes.matchAll(/\btop-(\d+)/g)].map(([, spacing]) => Number(spacing) * 4);
  const bottomEdge = (x, y, width, height, degrees, pivotX, pivotY) => {
    const angle = degrees * Math.PI / 180;
    return Math.min(...[x, x + width].map(edge => pivotY + (edge - pivotX) * Math.sin(angle) + (y + height - pivotY) * Math.cos(angle)));
  };
  const papers = [...folder.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)];
  const rotations = [...folder.matchAll(/rotate\((-?\d+) (\d+) (\d+)\)/g)];
  assert.equal(papers.length, 2);
  assert.equal(rotations.length, 2);
  const paperBottoms = papers.map((paper, index) => bottomEdge(...paper.slice(1).map(Number), ...rotations[index].slice(1).map(Number)));
  assert.equal(pocketStarts.length, 4);
  assert.equal(imageHeights.length, pocketStarts.length);
  for (const [index, start] of pocketStarts.entries()) {
    const top = index === 1 ? compactTop : defaultTop;
    assert.ok(paperBottoms.every(bottom => top + bottom * imageHeights[index] / Number(viewHeight) > start + 1));
    for (const [paperIndex, bottom] of paperBottoms.entries()) {
      const [, , , width, height] = papers[paperIndex].map(Number);
      // Bound the full easing curve, including overshoot and rotation around the paper's center.
      const maximumLift = 12 + Math.hypot(Number(width), Number(height)) * Math.sin(5 * Math.PI / 360);
      assert.ok(top + (bottom - maximumLift) * imageHeights[index] / Number(viewHeight) > start + 1,
        `paper ${paperIndex + 1} stays under the pocket at tier ${index + 1}`);
    }
  }
  const cards = source("components/subjects/workspace-cards.tsx");
  assert.match(cards, /<FolderCardFrame link=\{<Link[\s\S]*?absolute inset-0 z-20[\s\S]*?<Options[\s\S]*?pointer-events-auto/);
  assert.match(source("components/subjects/workspace-skeleton.tsx"), /<FolderCardFrame loading>/);
  assert.match(source("components/subjects/workspace-controls.tsx"), /data-options-open[\s\S]*?size-11/);
});

test("editorial card and skeleton share sizing, inline metadata and horizontal footer contracts", () => {
  const cards = source("components/subjects/workspace-cards.tsx");
  const skeleton = source("components/subjects/workspace-skeleton.tsx");
  for (const layout of ["materialCard.shell", "materialCard.subjectHeader", "materialCard.subjectContent",
    "materialCard.topicContent", "materialCardFooter", "materialCardAction"]) {
    assert.ok(cards.includes(layout) && skeleton.includes(layout), layout);
  }
  assert.match(materialCard.shell, /min-h-\[23.75rem\]/);
  assert.doesNotMatch(materialCard.shell, /overflow-hidden|line-clamp|(?:^|\s)h-\[/);
  assert.match(materialCard.title, /overflow-wrap:anywhere.*font-semibold.*leading-\[1.3\]/);
  assert.match(materialCardFooter, /flex items-center justify-between.*border-t/);
  assert.doesNotMatch(materialCardFooter, /flex-col|flex-wrap/);
  assert.match(materialCardAction, /min-h-11.*min-h-12/);
  assert.match(cards, /data-subject-metadata[^>]*>[^<]*topics[^<]* · [^<]*flashcards/);
});

test("material surface elevation leaves the resting cards and skeletons flat and borderless", () => {
  const layout = source("components/subjects/workspace-layout.ts");
  const skeleton = source("components/subjects/workspace-skeleton.tsx");
  const cards = source("components/subjects/workspace-cards.tsx");
  assert.doesNotMatch(materialCard.surface, /\bborder\b|\bshadow\b/);
  assert.match(layout, /0_4px_10px_rgba\(111,58,79,0\.10\)/);
  assert.match(layout, /motion-safe:.*transition-duration:240ms,130ms,260ms/);
  assert.match(layout, /has-\[\[data-card-action\]:active\].*-translate-y-px/);
  assert.doesNotMatch(skeleton, /materialCardElevation|materialActionPress|group\/material/);
  assert.match(cards, /export function MaterialCardItem[\s\S]*?<StaggerItem[\s\S]*?group\/material/);
});

test("artwork motion is guarded and press feedback belongs to the navigation links", () => {
  const frames = source("components/subjects/workspace-card-frames.tsx");
  const cards = source("components/subjects/workspace-cards.tsx");
  const layout = source("components/subjects/workspace-layout.ts");
  assert.match(cards, /pointerType === "mouse"[\s\S]*?pointerType === "pen"/);
  assert.match(cards, /onPointerDown=\{[\s\S]*?pointerType === "touch"/);
  assert.match(cards, /onPointerLeave=\{/);
  assert.match(frames, /motion-safe:.*360ms/);
  for (const amount of ["-translate-y-[7px]", "-translate-y-[10px]", "-rotate-4", "rotate-4"]) assert.ok(frames.includes(amount));
  assert.match(cards, /motion-safe:[^"\n]*-rotate-9[^"\n]*scale-\[1\.07\]/);
  assert.match(layout, /motion-safe:active:scale-\[\.96\]/);
  assert.match(frames, /motion-safe:has-\[\[data-card-action=folder\]:active\]:scale-\[\.985\]/);
  assert.equal((cards.match(/<Link[^>]*data-card-action(?=[\s=>])/g) ?? []).length, 3);
  assert.doesNotMatch(cards, /<Options[^>]*data-card-action/);
  assert.match(frames + cards + layout, /\[@media\(hover:hover\)_and_\(pointer:fine\)\]/);
  assert.match(frames, /loading \? undefined :/);
});

test("Tailwind emits hover capability, pointer ancestry, and reduced-motion selectors for Subjects cards", async () => {
  const from = resolve("app/globals.css");
  const { build } = await compile(source("app/globals.css"), { base: resolve("app"), from, onDependency() {} });
  const files = ["workspace-layout.ts", "workspace-card-frames.tsx", "workspace-cards.tsx"];
  const candidates = files.flatMap(file =>
    source(`components/subjects/${file}`).split(/[\s"`]+/).filter(token =>
      token.includes("card-hover") || token.includes("data-card-action") || token.startsWith("motion-safe:") || token.startsWith("motion-reduce:")));
  const css = build(candidates);
  assert.match(css, /@media\s*\(hover:hover\) and \(pointer:fine\)/);
  assert.ok(css.includes(":where(.group\\/material)[data-card-hover] *"));
  assert.match(css.split("\n").filter(line => line.includes("group-not-data")).join("\n"),
    /:not\(\*?\[data-card-hover\]\)/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(css, /:has\(:is\(\[data-card-action(?:="folder"|=folder)?\]:active\)\)/);
  assert.match(css, /transition-duration: 240ms,\s*130ms,\s*260ms/);
  assert.match(css, /scale: (?:0?\.96|96%)/);
  assert.match(css, /scale: (?:0?\.985|98\.5%)/);
  assert.match(css, /box-shadow: var\(--tw-inset-shadow\)/);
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
