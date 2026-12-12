import "server-only";
import { readImportSettings } from "./settings";
import { ImportError } from "./errors";

export const MODEL = "openai/gpt-oss-120b";
export const providerLimits = () => ({
  rpm: Number(process.env.SMART_IMPORT_RPM ?? 20),
  tpm: Number(process.env.SMART_IMPORT_TPM ?? 8000),
  chunks: Number(process.env.SMART_IMPORT_CHUNKS ?? 4),
});

export function providerConfig() {
  const env = process.env;
  const { rpm, tpm, chunks } = providerLimits();
  const ready = env.SMART_IMPORT_APPROVED === "true" &&
    env.SMART_IMPORT_PROVIDER === "groq" && env.SMART_IMPORT_MODEL === MODEL &&
    Boolean(env.GROQ_API_KEY?.trim()) &&
    [rpm, tpm, chunks].every(Number.isSafeInteger) &&
    rpm >= 1 && rpm <= 30 && tpm >= 8000 && tpm <= 100000 &&
    chunks >= 1 && chunks <= 6;
  return { provider: "Groq", model: MODEL, ready };
}

export async function generationLimits() {
  if (providerConfig().ready) {
    const settings = await readImportSettings();
    if (settings.enabled) return settings;
  }
  throw new ImportError("Smart Import is unavailable. You can still create flashcards manually.", 503);
}

export async function importAvailability() {
  try {
    const { fileMB } = await generationLimits();
    return { available: true, fileMB };
  } catch {
    return { available: false, fileMB: 0 };
  }
}
