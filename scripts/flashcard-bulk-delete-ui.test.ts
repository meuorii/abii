import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (name: string) => readFileSync("components/subjects/" + name + ".tsx", "utf8");
const collection = source("topic-detail-client");
const subject = source("subject-detail-client");
const dialog = source("delete-all-flashcards-dialog");

test("Topic replaces only the study shortcut and Subject exposes deletion through All Flashcards options", () => {
  assert.doesNotMatch(collection, /Study Topic|\/review\/setup/);
  assert.match(collection, /topicId && <Button variant="outline" className="whitespace-nowrap"[\s\S]*<Trash2[^>]*\/>Delete All\s*<\/Button>\}\s*\{topicId \? <Options label="Add Flashcards"/);
  assert.match(subject, /Study Subject[\s\S]*<SubjectActions[\s\S]*deleteFlashcards=\{active === "flashcards" \? controls.deleteFlashcards : undefined\}/);
  assert.match(source("subject-actions"), /deleteFlashcards \? \[\{ label: "Delete All Flashcards"[\s\S]*labels.delete/);
  assert.doesNotMatch(source("study-library"), /deleteFlashcards/);
});

test("both controls use the same full collection, filter and mutation guards", () => {
  assert.match(subject, /useFlashcardControls\([\s\S]*<FlashcardPanel controls=\{controls\}/);
  assert.match(collection, /filtered = Boolean\(term\) \|\| state.type !== "all" \|\| topicFilter !== "all"/);
  assert.match(collection, /disabledReason = busy \|\| refreshing \|\| deleteAll[\s\S]*!cards.length[\s\S]*filtered \?[\s\S]*if \(!disabledReason\) setDeleteAll\(true\)/);
  assert.match(collection, /disabled=\{Boolean\(deleteFlashcards.disabledReason\)\}/);
  assert.match(source("workspace-controls"), /action.disabledReason : action.unavailable\) return <button[^>]*disabled/);
  assert.match(collection, /onDeleted=\{deleted => \{[\s\S]*clear\(\);\s*refresh\(\);\s*toast\(/);
  assert.match(collection, /startTransition\(\(\) => router.refresh\(\)\)/);
});

test("the editorial confirmation uses a fresh scope, exact typed word and a confirmed server count", () => {
  assert.match(dialog, /\/flashcards\/bulk-delete\$\{topicId \? .\?topicId=\$\{topicId\}/);
  assert.match(dialog, /fetch\(endpoint, \{ cache: "no-store"/);
  assert.match(dialog, /presentation="editorial" open action="delete" alert/);
  for (const text of ["cannot be undone", "preview.count", "preview.topicName", "preview.subjectName",
    "review records", "active quizzes", "Completed quiz history", "modalCancelClass", "modalPrimaryClass"]) {
    assert.ok(dialog.includes(text), text);
  }
  assert.match(dialog, /busy \|\| submitting.current \|\| !preview\?\.count \|\| typed !== "DELETE"/);
  assert.match(dialog, /disabled=\{busy \|\| !preview\?\.count \|\| typed !== "DELETE"\}/);
  assert.match(dialog, /confirm: typed, confirmation: preview.confirmation/);
  assert.match(dialog, /if \(response.ok && result\?\.deleted === preview.count\) \{\s*onDeleted\(result.deleted\)/);
  assert.match(dialog, /finally \{[\s\S]*setTyped\(""\);\s*setPreview\(null\)/);
  assert.match(dialog, /setAttempt\(value => value \+ 1\)[\s\S]*Refresh count/);
  assert.equal(dialog.match(/method: "DELETE"/g)?.length, 1);
});
