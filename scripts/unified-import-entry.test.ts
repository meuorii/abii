import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { flashcardCollectionHref, flashcardEditorHref } from "@/lib/subjects/workspace";

const read = (name: string) => readFileSync("components/subjects/" + name + ".tsx", "utf8");

test("Topic Detail keeps one ordered dropdown and only the file route depends on AI availability", () => {
  const collection = read("topic-detail-client");
  const action = collection.match(/topicId \? <Options label="Add Flashcards"([\s\S]*?)\/> : topics\.length/);
  assert.ok(action);
  assert.deepEqual([...action[1].matchAll(/label: "([^"]+)"/g)].map(match => match[1]), [
    "Create manually", "Paste & Import", "Import from File",
  ]);
  assert.match(action[1], /"Create manually", href: flashcardEditorHref\(subjectId, topicId\)/);
  assert.match(action[1], /"Paste & Import", href: .*flashcardCollectionHref\(subjectId, topicId\).*\/paste` \}/);
  assert.match(action[1], /"Import from File", href: .*flashcardCollectionHref\(subjectId, topicId\).*\/import`, unavailable: !importAvailable/);
  assert.equal((action[1].match(/importAvailable/g) ?? []).length, 1);
  assert.match(collection, /topics\.length \? <Link href=\{flashcardEditorHref\(subjectId\)\}/);
  assert.match(collection, /onEdit=\{card => router.push\(flashcardEditorHref\(subjectId, topicId, card.id\)\)/);
  assert.equal(flashcardEditorHref("s", "t"), "/subjects/s/flashcards/new?topicId=t");
  assert.equal(flashcardCollectionHref("s", "t"), "/subjects/s/topics/t");
});

test("The shared options disclosure exposes keyboard, dismissal and disabled states", () => {
  const controls = read("workspace-controls").split("export function Options(")[1];
  for (const token of ["ArrowUp", "ArrowDown", "Home", "End", "Escape", "trigger.current?.focus()", "onBlur", "pointerdown", "aria-expanded", "aria-controls"]) {
    assert.ok(controls.includes(token), token);
  }
  assert.match(controls, /action\.unavailable[\s\S]*disabled[\s\S]*Currently unavailable[\s\S]*<Link/);
  assert.match(read("workspace-controls"), /optionClass = "flex min-h-11/);
  assert.match(read("workspace-skeleton"), /kind === "flashcards" && !tabs \? bar\("h-11 w-full @\[34rem\]:w-45"\)/);
});
