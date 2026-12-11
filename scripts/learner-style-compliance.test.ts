import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const sourceRoots = [
  "app/(authenticated)",
  "components/app-shell.tsx",
  "components/dashboard",
  "components/subjects",
  "components/review",
  "components/progress",
  "components/badges",
  "components/settings",
  "components/profile",
  "components/notifications",
  "components/ui/abii-page-hero.tsx",
  "components/ui/button.tsx",
  "components/ui/checkbox.ts",
  "components/ui/input.tsx",
  "components/ui/learner-navigation.tsx",
  "components/ui/learner-pagination.tsx",
  "components/ui/modal.tsx",
  "components/ui/navigation.tsx",
  "components/ui/progress-bar.tsx",
  "components/ui/range-input.ts",
  "components/ui/skeleton.tsx",
  "components/ui/toast-config.ts",
  "components/ui/toast.tsx",
  "components/ui/workspace-chrome.tsx",
];

function walk(root: string): string[] {
  const absolute = path.resolve(root);
  if (!statSync(absolute).isDirectory()) return [absolute];
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(absolute, entry.name);
    if (entry.isDirectory()) return walk(child);
    return /\.(?:tsx|ts)$/.test(entry.name) ? [child] : [];
  });
}

function walkModuleCss(root: string): string[] {
  const absolute = path.resolve(root);
  if (!statSync(absolute).isDirectory()) return absolute.endsWith(".module.css") ? [absolute] : [];
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(absolute, entry.name);
    if (entry.isDirectory()) return walkModuleCss(child);
    return entry.name.endsWith(".module.css") ? [child] : [];
  });
}

function findViolations(file: string, source: string) {
  const violations: string[] = [];
  const locationAt = (index: number) => `${file}:${source.slice(0, index).split(/\r?\n/).length}`;
  for (const match of source.matchAll(/(?:text|bg|border|ring|outline|accent|divide|fill|stroke|decoration)-\[[^\]\r\n]*#[\da-f]{3,8}[^\]]*\]/gi)) {
    const adminHeroBorder = file.replaceAll("\\", "/") === "components/ui/abii-page-hero.tsx" && match[0] === "border-[#F6DCE5]";
    if (!adminHeroBorder) violations.push(`${locationAt(match.index ?? 0)}: hardcoded color in a Tailwind utility; use an approved semantic utility`);
  }
  for (const match of source.matchAll(/\b(?:text|bg|border|ring|outline)-pink-(?:active|accent|primary|card|soft)\b/g)) {
    violations.push(`${locationAt(match.index ?? 0)}: legacy pink alias in a learner class definition`);
  }
  for (const match of source.matchAll(/\[--[\w-]+:#[\da-f]{3,8}\]/gi)) {
    const progressRowState = file.replaceAll("\\", "/") === "components/progress/progress-layout.ts" &&
      ["[--progress-row-hover:#B83D65]", "[--progress-row-pressed:#A33156]"].includes(match[0]);
    if (!progressRowState) violations.push(`${locationAt(match.index ?? 0)}: local color token; use the approved semantic utility`);
  }
  for (const match of source.matchAll(/style=\{\{[^}]*\b(?:color|background|backgroundColor|borderColor|outlineColor|margin|padding|gap|display|position|top|left|right|bottom|width|height)\s*:\s*(?:#[\da-f]{3,8}|["'][^"']*["']|\d+(?:px|rem|em|%)?)(?:\s*[,}])/gi)) {
    violations.push(`${locationAt(match.index ?? 0)}: static inline presentation; use a Tailwind utility`);
  }
  return violations;
}

test("learner source uses semantic presentation styles", () => {
  const files = sourceRoots.flatMap(walk);
  const violations = files.flatMap((file) => findViolations(path.relative(process.cwd(), file), readFileSync(file, "utf8")));
  const modules = sourceRoots.flatMap(walkModuleCss);
  violations.push(...modules.map((file) => `${path.relative(process.cwd(), file)}: learner CSS Modules are not allowed`));
  assert.deepEqual(violations, [], violations.join("\n"));

  const globals = readFileSync("app/globals.css", "utf8");
  assert.doesNotMatch(globals, /\.learner-theme\s+\.abii-|\.learner-modal-theme\s+\.learner-|\.abii-checkbox/,
    "ordinary learner component selectors should live in Tailwind class strings");
});

test("style compliance check catches a synthetic learner violation", () => {
  const invalid = '<div className="text-[#153B56] text-pink-active [--local-accent:#B83D65]" style={{ color: "#153B56", marginTop: "8px" }} />';
  const violations = findViolations("synthetic/invalid.tsx", invalid);
  assert.equal(violations.length, 4);
  assert.match(violations[0], /synthetic\/invalid\.tsx:1/);
  assert.match(violations[0], /hardcoded color/);
  assert.match(violations[1], /legacy pink alias/);
  assert.match(violations[2], /local color token/);
  assert.match(violations[3], /static inline presentation/);
});

test("learner underline states use the official accent and muted text", () => {
  const states = readFileSync("components/ui/learner-underline-state.ts", "utf8");
  assert.match(states, /selected: "border-primary text-primary"/);
  assert.match(states, /idle: "border-transparent text-muted hover:text-foreground"/);
  for (const file of ["subjects/workspace-controls.tsx", "badges/badges-page.tsx", "notifications/notification-center.tsx"]) {
    assert.match(readFileSync(`components/${file}`, "utf8"), /learnerUnderlineState\.selected[^\n]+learnerUnderlineState\.idle/, file);
  }
  assert.match(readFileSync("components/review/review-overview.tsx", "utf8"), /<WorkspaceTabs\b/);
});

test("both mark-all-as-read actions use the same official accent", () => {
  const layout = readFileSync("components/notifications/notification-layout.ts", "utf8");
  assert.match(layout, /markAll: [^\n]+\btext-primary\b/);
  for (const file of ["notification-center.tsx", "notification-bell.tsx"]) {
    const source = readFileSync(`components/notifications/${file}`, "utf8");
    assert.match(source, /onClick=\{\(\) => void markAll\(\)\} className=\{layout\.markAll/);
  }
});

test("Review Setup distinguishes committed selection from keyboard focus", () => {
  const choice = readFileSync("components/review/setup-choice.tsx", "utf8");
  assert.match(choice, /has-\[:focus-visible\]:outline-2 has-\[:focus-visible\]:outline-offset-2 has-\[:focus-visible\]:outline-primary-active/);
  assert.match(choice, /selected \? "bg-secondary-surface" : "bg-background"/);
  assert.match(choice, /type="radio"[^\n]+checked=\{selected\}/);
  assert.doesNotMatch(choice, /text-primary-active/);
  const library = readFileSync("components/review/library-select.tsx", "utf8");
  assert.match(library, /aria-selected:bg-secondary-surface/);
  assert.match(library, /activeIndex === index \? " outline-2 -outline-offset-2 outline-primary-active"/);
});
