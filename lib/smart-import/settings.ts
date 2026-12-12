import "server-only";
import { ADMIN_SETTINGS_ID } from "@/lib/admin/settings-contract";
import { connectToDatabase } from "@/lib/mongodb";
import { AdminSettings } from "@/models/AdminSettings";
import { limitKeys, maxLimits, validLimit, type ImportSettings, type Limits } from "./limits";

/** A bad deployment value must never silently raise a budget. */
export function importCeilings(): Limits {
  const caps = { ...maxLimits };
  for (const key of limitKeys) {
    const suffix = key === "fileMB" ? "FILE_MB" : key.toUpperCase();
    const raw = process.env[`SMART_IMPORT_MAX_${suffix}`];
    if (raw === undefined || raw === "") continue;
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || !validLimit(key, value, maxLimits)) throw new Error("Invalid Smart Import ceiling.");
    caps[key] = value;
  }
  return caps;
}

/** Clamp existing limits immediately when an operator lowers a ceiling. */
export function effectiveImportSettings(saved: Partial<ImportSettings> | null | undefined, caps: Limits): ImportSettings {
  const values = { ...caps, enabled: false };
  if (!saved) return values;
  for (const key of limitKeys) {
    const value = saved[key];
    if (!validLimit(key, value, maxLimits)) return { ...caps, enabled: false };
    values[key] = Math.min(caps[key], value);
  }
  return { ...values, enabled: saved.enabled === true };
}

export async function readImportSettings(): Promise<ImportSettings> {
  await connectToDatabase();
  const row = await AdminSettings.findById(ADMIN_SETTINGS_ID).select("smartImport").lean();
  return effectiveImportSettings(row?.smartImport, importCeilings());
}
