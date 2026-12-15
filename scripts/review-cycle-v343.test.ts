import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { layoutLibraryMenu, searchLibrary, resolveReviewScope } from "../components/review/review-setup-state";
import { displayEnumerationOption } from "../lib/quiz/option-display";
import { emptyTypeProgress, type SetupSubject } from "../lib/quiz/types";
import { modeGrid, quizProgressTrack, setupSummaryGrid } from "../components/review/review-layout";

const counts = { "multiple-choice": 2, identification: 4, "true-false": 4, random: 4 };
const dueEligible = { "multiple-choice": 0, identification: 1, "true-false": 1, random: 1 };
const material = { flashcardCount: 7, mastered: 1, usableCount: 4, masteryProgress: 25, completedRequirements: 2, totalRequirements: 8, eligible: counts, dueEligible, dueCardCount: 1 };
const library: SetupSubject[] = [
  { ...material, id: "s1", name: "Écologie marine", typeMastery: emptyTypeProgress(), topics: [{ ...material, id: "t1", name: "Ocean systems" }] },
  { ...material, id: "s2", name: "Number theory", typeMastery: emptyTypeProgress(), topics: [] },
];

test("subject and topic search matches the loaded names without changing order or counts", () => {
  assert.deepEqual(searchLibrary(library, "  marine  ECOLOGIE "), [library[0]]);
  assert.deepEqual(searchLibrary(library, ""), library);
  assert.deepEqual(searchLibrary(library[0].topics, "ocean"), library[0].topics);
  assert.deepEqual(searchLibrary(library, "no match"), []);
});

test("switching subjects cannot retain a foreign topic or use its quiz eligibility", () => {
  const valid = resolveReviewScope(library, "topic", "s1", "t1");
  assert.equal(valid.material?.dueEligible?.["multiple-choice"], 0);
  assert.equal(valid.material?.eligible.identification, 4);
  assert.equal(valid.material?.flashcardCount, 7);
  assert.equal(valid.topic?.id, "t1");
  const foreign = resolveReviewScope(library, "topic", "s2", "t1");
  assert.equal(foreign.topic, null);
  assert.equal(foreign.material, null);
  assert.equal(resolveReviewScope(library, "subject", "s2", "t1").material?.id, "s2");
});

test("dropdown opens upward near the bottom and remains inside a narrow viewport", () => {
  const edge = layoutLibraryMenu({ left: 235, width: 85, top: 415, bottom: 459 }, { left: 0, top: 0, width: 320, height: 480 });
  assert.equal(edge.above, true);
  assert.ok(edge.left + edge.width <= 312);
  assert.ok(edge.maxHeight <= 399);
  assert.equal(layoutLibraryMenu({ left: 20, width: 210, top: 10, bottom: 54 }, { left: 0, top: 0, width: 320, height: 700 }).above, false);
  const keyboardViewport = layoutLibraryMenu({ left: 24, width: 270, top: 141, bottom: 185 }, { left: 0, top: 96, width: 320, height: 184 });
  assert.equal(keyboardViewport.edge, 104);
  assert.equal(keyboardViewport.maxHeight, 168);
});

test("enumeration display joins generated items without changing legitimate prefixes or commas", () => {
  const options = ["Array\nQueue\nStack", "1. Paris, Texas\r\n2.718\r\n802.11", "1) Alpha", "Only, one"];
  assert.deepEqual(options.map(displayEnumerationOption), ["Array, Queue, Stack", "1. Paris, Texas, 2.718, 802.11", "1) Alpha", "Only, one"]);
  assert.equal(options[0], "Array\nQueue\nStack");
});

test("session keeps progress inside the answering card and preserves indexed enumeration inputs", async () => {
  const session = await readFile("components/review/quiz-session.tsx", "utf8");
  const skeleton = await readFile("components/review/review-skeletons.tsx", "utf8");
  assert.match(session, /<section aria-labelledby="question-heading"[\s\S]*?quizProgressTrack[\s\S]*?<h2 id="question-heading"/);
  assert.match(session, /answerPayload\(question, selectedTruth \?\? selectedOption/);
  assert.match(await readFile("lib/quiz/answer-interaction.ts", "utf8"), /\{ selectedIndex: choice \}/);
  assert.ok(session.includes('aria-label={`Item ${i + 1}`}'));
  assert.match(skeleton, /data-skeleton-section="question"[\s\S]*?quizProgressTrack/);
  assert.match(quizProgressTrack, /w-16.*w-20.*w-24.*w-32/);
});

test("setup retains native radio state, selector semantics, and eligibility-driven summary", async () => {
  const [setup, choice, dropdown, skeleton] = await Promise.all(
    ["review-setup", "setup-choice", "library-select", "review-skeletons"].map(name => readFile("components/review/" + name + ".tsx", "utf8")),
  );
  assert.match(choice, /type="radio"[^>]*checked=\{selected\}[^>]*disabled=\{disabled\}/);
  assert.match(choice, /className="sr-only"/);
  assert.match(choice, /motion-safe:active:scale/);
  assert.match(dropdown, /popover="manual"/);
  assert.match(dropdown, /role="combobox"[\s\S]*?aria-activedescendant[\s\S]*?role="listbox"[\s\S]*?aria-selected/);
  assert.match(setup, /const counts = reviewFilter === "due" \? dueScopeCounts : scopeCounts/);
  assert.match(setup, /const available = type \? counts\?\.\[type\] \?\? null : null/);
  assert.match(setup, /Eligible questions[\s\S]*?\{available \?\? "—"\}/);
  assert.match(setup, /progress=\{scopeMastery\}/);
  assert.match(skeleton, /scope === "topic" \? 2 : 1/);
  assert.match(modeGrid, /grid-cols-2.*grid-cols-4/);
  assert.match(setupSummaryGrid, /3fr.*7fr/);
});
