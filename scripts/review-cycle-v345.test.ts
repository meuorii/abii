import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const setup = readFile("components/review/review-setup.tsx", "utf8");
const skeleton = readFile("components/review/review-skeletons.tsx", "utf8");
const progressBar = readFile("components/progress/mastery-progress-bar.tsx", "utf8");

test("summary and loading state share S4.1 geometry with scope-aware metadata", async () => {
  const [loaded, loading] = await Promise.all([setup, skeleton]);
  for (const part of ["card", "eligiblePanel", "eligibleCount", "details", "metadata", "field", "mastery", "indicators", "indicator", "indicatorIcon", "action"]) {
    const use = new RegExp(`setupSummaryGeometry\\.${part}\\b`);
    assert.match(loaded, use);
    assert.match(loading, use);
  }
  assert.match(loaded, /<dl className=\{setupSummaryGeometry.metadata\}>/);
  assert.match(loaded, /scope !== "all"[^\n]*selectedSubject\?\.name \?\? "Choose a subject"/);
  assert.match(loaded, /scope === "topic"[^\n]*selectedTopic\?\.name \?\? "Choose a topic"/);
  assert.match(loading, /scope === "topic" \? 4 : scope === "subject" \? 3 : 2/);
});

test("scope mastery uses actual requirements and the summary-specific progress variant", async () => {
  const [loaded, progress] = await Promise.all([setup, progressBar]);
  assert.match(loaded, /scopeMastery = scope === "all" \? allProgress : material\?\.masteryProgress/);
  assert.match(loaded, /hasScopeMastery && scopeMastery !== undefined/);
  assert.ok(loaded.includes('ariaLabel={`${material?.name ?? scopeName} mastery progress`}'));
  assert.match(loaded, /No mastery requirements apply to this scope yet/);
  assert.match(loaded, /<MasteryPills[^>]*progress=\{scopeTypeMastery\}[^>]*variant="editorial"/);
  assert.match(loaded, /total > 0 && done === total/);
  assert.match(loaded, /complete \? "bg-secondary-surface text-primary" : "bg-background text-muted"/);
  assert.match(loaded, /\{done\}\/\{total\} complete/);
  assert.match(progress, /role="progressbar"[\s\S]*?aria-valuenow=\{percentage\}/);
  assert.match(progress, /duration-240.*duration-500/);
});

test("summary preserves eligibility states and start request safeguards", async () => {
  const loaded = await setup;
  assert.match(loaded, /if \(!canStart \|\| !type \|\| pending.current\) return;\s*pending.current = true;/);
  assert.match(loaded, /setError\(message\);[\s\S]*?pending.current = false;\s*setStarting\(false\)/);
  assert.match(loaded, /No cards are currently due in this scope. Try All available cards\./);
  assert.match(loaded, /Eligibility for this configuration is unavailable/);
  assert.match(loaded, /Only eligible flashcards are included for this quiz mode/);
  assert.match(loaded, /aria-live="polite" aria-atomic="true"/);
  assert.match(loaded, /size="lg"[^>]*disabled=\{!canStart\} aria-busy=\{starting\}/);
  assert.match(loaded, /Preparing Your Review…" : error \? "Retry Start Review" : "Start Review"/);
  assert.match(loaded, /error && <p role="alert"/);
  assert.match(loaded, /loadFailed \? <section role="alert"[\s\S]*?!subjects.length \|\| !totalCards \? <section/);
});
