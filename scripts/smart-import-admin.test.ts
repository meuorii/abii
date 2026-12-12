import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assertImportChange, SettingsInputError, validateSettingsPatch } from "@/lib/admin/settings-contract";
import { saveSettings } from "@/lib/admin/settings";
import { AdminAccessError } from "@/lib/auth/admin-session-state";
import { safeAdminPath } from "@/lib/auth/redirect";
import { budgetState, limitKeys, maxLimits, type ImportMetrics } from "@/lib/smart-import/limits";
import { effectiveImportSettings, importCeilings } from "@/lib/smart-import/settings";
import { AdminSettings } from "@/models/AdminSettings";
import { actions } from "@/models/AdminAuditLog";

function patch(overrides: Record<string, unknown> = {}) {
  return { section: "smartImport", revision: 0, values: { ...maxLimits, enabled: false, confirmed: false, ...overrides } };
}

test("Smart Import starts off, malformed stored limits fail closed, and tighter deployment ceilings apply immediately", () => {
  assert.deepEqual(effectiveImportSettings(undefined, maxLimits), { ...maxLimits, enabled: false });
  assert.equal(effectiveImportSettings({ enabled: true }, maxLimits).enabled, false);
  const caps = { ...maxLimits, tokens: 8_000, daily: 1 };
  assert.deepEqual(effectiveImportSettings({ ...maxLimits, enabled: true }, caps), { ...caps, enabled: true });
  assert.throws(() => validateSettingsPatch(patch(), caps), SettingsInputError);
  const old = process.env.SMART_IMPORT_MAX_FILE_MB;
  try {
    process.env.SMART_IMPORT_MAX_FILE_MB = "2";
    assert.equal(importCeilings().fileMB, 2);
    for (const value of ["5", "-1", "0", "2x", "2.5"]) {
      process.env.SMART_IMPORT_MAX_FILE_MB = value;
      assert.throws(importCeilings, /ceiling/);
    }
  } finally {
    if (old === undefined) delete process.env.SMART_IMPORT_MAX_FILE_MB;
    else process.env.SMART_IMPORT_MAX_FILE_MB = old;
  }
});

test("Server validators reject secrets, extra fields, invalid limits, missing confirmation and unverified activation", () => {
  for (const key of limitKeys) {
    for (const value of [0, -1, 1.5, "1", maxLimits[key] + 1, null, undefined]) {
      assert.throws(() => validateSettingsPatch(patch({ [key]: value })), SettingsInputError);
    }
  }
  for (const values of [{ tokens: 7999 }, { apiKey: "untrusted" }, { provider: "other" }, { enabled: "1" }, { confirmed: 1 }]) {
    assert.throws(() => validateSettingsPatch(patch(values)), SettingsInputError);
  }
  assert.throws(() => assertImportChange(validateSettingsPatch(patch()), true, true), /Confirm disabling/);
  assert.throws(() => assertImportChange(validateSettingsPatch(patch({ enabled: true })), false, false), /verification/);
  const pause = validateSettingsPatch(patch({ confirmed: true }));
  assert.doesNotThrow(() => assertImportChange(pause, true, false));
  assert.deepEqual(pause.values, { ...maxLimits, enabled: false });
  assert.equal(new AdminSettings({ _id: "primary", smartImport: pause.values }).validateSync(), undefined);
  assert.ok(new AdminSettings({ _id: "primary", smartImport: { ...pause.values, concurrent: 2 } }).validateSync());
  assert.ok(actions.includes("settings.smartImport"));
});

test("Invalid administrator credentials cannot save a valid import patch", async () => {
  const old = process.env.AUTH_SECRET;
  try {
    process.env.AUTH_SECRET = "isolated admin signature test key, test scope only";
    await assert.rejects(saveSettings("invalid-token", patch()), (error: unknown) => error instanceof AdminAccessError && error.status === 401);
  } finally {
    if (old === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = old;
  }
});

test("Shared budget accounts for pending reservations, cooldown, stale snapshots and UTC rollover", () => {
  const now = Date.parse("2026-11-30T23:59:20Z");
  const sample: ImportMetrics = { attempts: 2, completed: 1, failed: 0, generated: 5, tokens: 500, reserved: 8500, requests: 2, updatedAt: new Date(now).toISOString(), blockedUntil: null };
  assert.equal(budgetState(null, maxLimits, now), "unavailable");
  assert.equal(budgetState(sample, maxLimits, now), "healthy");
  assert.equal(budgetState(sample, maxLimits, now + 45_000), "stale");
  assert.equal(budgetState({ ...sample, updatedAt: new Date(now - 300_000).toISOString() }, maxLimits, now), "stale");
  assert.equal(budgetState({ ...sample, requests: 500 }, maxLimits, now), "exhausted");
  assert.equal(budgetState({ ...sample, reserved: 142_001 }, maxLimits, now), "exhausted");
  assert.equal(budgetState({ ...sample, reserved: 142_000 }, maxLimits, now), "low");
  assert.equal(budgetState({ ...sample, blockedUntil: new Date(now + 1000).toISOString() }, maxLimits, now), "limited");
});

test("Admin route and responsive controls reuse the existing gates and layout", () => {
  const route = readFileSync("app/api/admin/settings/route.ts", "utf8");
  assert.match(route, /GET\(request: Request\)[\s\S]*requireAdmin\(\)[\s\S]*await readSmartImportSnapshot\(\)/);
  assert.match(route, /POST\(request: Request\)[\s\S]*trustedAdminOrigin\(request\)[\s\S]*requireAdmin\(\)[\s\S]*await saveSettings/);
  const path = "/admin/settings/smart-import";
  assert.equal(safeAdminPath(path), path);
  assert.equal(safeAdminPath(path + "/unsafe"), "/admin");
  const component = readFileSync("components/admin/smart-import-settings.tsx", "utf8");
  for (const token of ["SettingsSwitch", "<Modal", "settingsSplit", "settingsActions", "aria-invalid", "revealOnFocus", "role=\"alert\"", "Save Settings"]) {
    assert.ok(component.includes(token));
  }
  const skeleton = readFileSync("components/admin/import-settings-skeleton.tsx", "utf8");
  assert.match(skeleton, /@min-\[800px\]\/import:grid-cols-2/);
  assert.match(skeleton, /flex-col gap-3 sm:flex-row-reverse/);
  assert.doesNotMatch(component, /GROQ_API_KEY|process\.env/);
});
