import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";

const read = (path: string) => readFileSync(path, "utf8");
const editor = read("components/subjects/import/paste-editor.tsx");

test("prompt choices reuse accessible setup cards with independent preferences", () => {
  assert.match(editor, /import \{ SetupChoice \} from "@\/components\/review\/setup-choice"/);
  assert.equal((editor.match(/<SetupChoice\b/g) ?? []).length, 4);
  for (const title of ["Learn &amp; Remember", "Exam Practice", "My Materials Only", "Full Topic"]) assert.ok(editor.includes(title));
  assert.equal((editor.match(/name="prompt-style"/g) ?? []).length, 2);
  assert.equal((editor.match(/name="prompt-coverage"/g) ?? []).length, 2);
  for (const value of ["exam", "comprehensive"]) assert.ok(editor.includes("selected={" + value + "}"));
  for (const name of ["exam", "comprehensive"]) assert.ok(editor.includes(`[${name}, set${name[0].toUpperCase() + name.slice(1)}] = useState(false)`));
  for (const name of ["hints", "explanations"]) assert.ok(editor.includes(`[${name}, set${name[0].toUpperCase() + name.slice(1)}] = useState(true)`));
  assert.match(read("components/review/setup-choice.tsx"), /type="radio"[\s\S]*?className="sr-only"/);
});

test("guide is optional and does not invoke clipboard or change the draft", () => {
  const button = editor.match(/<Button[^>]*aria-label="How to import flashcards"[\s\S]*?<\/Button>/)?.[0];
  assert.ok(button);
  assert.match(button, /onClick=\{\(\) => setGuideOpen\(true\)\}/);
  assert.match(button, /<CircleHelp aria-hidden="true"/);
  assert.doesNotMatch(button, /clipboard|update\(|review\(/);
  assert.match(editor, /useState\(false\);\s*const \[hints/);
  assert.match(editor, /<Modal open=\{guideOpen\} onClose=\{\(\) => setGuideOpen\(false\)\}/);
  for (const text of ["Copy the AI prompt", "Create your flashcards", "Paste into Abii", "Review and save", "Quick tip", "Got it"]) assert.ok(editor.includes(text));
  assert.match(editor, /navigator\.clipboard\.writeText\(aiPrompt\)/);
  assert.match(editor, /setShowPrompt\(true\)/);
  assert.match(editor, /readOnly aria-label="AI prompt"/);
  assert.match(editor, /Copying switches this draft to Strict Structured and keeps all pasted text/);
});

test("all prompt and learning support combinations remain parseable", () => {
  for (const exam of [false, true]) for (const comprehensive of [false, true])
    for (const hints of [false, true]) for (const explanations of [false, true]) {
      const prompt = structuredPrompt({ exam, comprehensive, hints, explanations });
      const rows = prompt.split("\n").filter(line => line.startsWith("[Question]")).join("\n");
      const parsed = parsePaste(rows, "structured");
      assert.deepEqual(parsed.issues, []);
      assert.ok(parsed.cards.length);
      assert.equal(prompt.includes("Leave Hint empty."), !hints);
      assert.equal(prompt.includes("Leave Explanation empty."), !explanations);
    }
});
