import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parsePaste } from "@/lib/smart-import/paste-parser";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { validateSettingsPatch } from "@/lib/admin/settings-contract";

const read = (path: string) => readFileSync(path, "utf8");

test("retired generation is rejected and only paste actions remain", () => {
  const route = read("app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts");
  assert.match(route, /action === "generate"[^\n]*410/);
  assert.doesNotMatch(route, /smart-import\/(generate|config)|x-file-name|x-import-consent/);
  for (const action of ["paste", "check", "save"]) assert.match(route, new RegExp('"' + action + '"'));
  assert.match(route, /trustedOrigin/);
  assert.match(route, /requireDestination\(key\)/);
  const menu = read("components/subjects/topic-detail-client.tsx");
  assert.match(menu, /label: "Paste & Import"/);
  assert.doesNotMatch(menu, /Import from File/);
  assert.match(read("app/(authenticated)/subjects/[subjectId]/topics/[topicId]/import/page.tsx"), /Topic\.exists[\s\S]*?redirect\(\x60\/subjects/);
});

test("paste prompts, support and administration remain independently validated", () => {
  for (const exam of [false, true]) for (const comprehensive of [false, true]) {
    const prompt = structuredPrompt({ exam, comprehensive, hints: true, explanations: true });
    const rows = prompt.split("\n").filter(line => line.startsWith("[Question]")).join("\n");
    assert.deepEqual(parsePaste(rows, "structured").issues, []);
  }
  assert.throws(() => validateSettingsPatch({ section: "smartImport", revision: 0, values: { enabled: true } }));
  assert.doesNotThrow(() => validateSettingsPatch({ section: "preferences", revision: 0,
    values: { sessionWarningEnabled: true, sessionWarningLeadMinutes: 5, operationalWarnings: true } }));
});
