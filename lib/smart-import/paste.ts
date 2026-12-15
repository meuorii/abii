import "server-only";
import { Types } from "mongoose";
import { SmartImport, type JobKey } from "@/models/SmartImport";
import { checkDuplicates, validate } from "./cards";
import type { DraftCard, Review } from "./contract";
import { ImportError } from "./errors";
import { requireDestination } from "./jobs";
import { parsePaste, type PasteFormat } from "./paste-parser";
import { collision, DAY } from "./quota";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatValid(format: unknown): format is PasteFormat {
  return format === "structured" || format === "enhanced" || format === "auto" || (object(format) && Object.keys(format).every(key => ["field", "record", "literalTabs"].includes(key)) &&
    (format.literalTabs === undefined || (format.literalTabs === true && format.field === "\t" && format.record === "\n")) &&
    typeof format.field === "string" && typeof format.record === "string");
}

/** No upload, provider reservation or AI attempt. Persist only normalized,
 * eligible review rows and their source references in the existing TTL job. */
export async function preparePaste(key: JobKey, input: unknown): Promise<Review> {
  if (!object(input) || Object.keys(input).length !== 3 || typeof input.text !== "string" ||
      typeof input.excludeInvalid !== "boolean" || !formatValid(input.format)) {
    throw new ImportError("Invalid paste request. Check the text and separators.");
  }
  const parsed = parsePaste(input.text, input.format);
  if (parsed.error) throw new ImportError(parsed.error);
  if (!parsed.cards.length) throw new ImportError("Correct at least one entry before reviewing your flashcards.");
  if (parsed.issues.length && !input.excludeInvalid) {
    throw new ImportError("Correct the invalid entries or explicitly exclude them before review.");
  }

  const drafts = parsed.cards.map(({ row, ...card }): DraftCard => ({
    ...(card.supportIssue ? card : validate(card)),
    id: new Types.ObjectId().toHexString(), source: "Pasted row " + row, excerpt: "", duplicate: null,
  }));
  const checked = await checkDuplicates(key, drafts);
  const cards = checked.filter(card => card.duplicate !== "exact");
  await requireDestination(key);
  const expiresAt = new Date(Date.now() + DAY);
  const review: Review = {
    paste: true, filename: "Pasted flashcards", cards, generated: drafts.length,
    duplicates: checked.length - cards.length, skipped: parsed.issues.length, warnings: [],
    expiresAt: expiresAt.toISOString(),
  };
  try {
    await SmartImport.create({ ...key, state: "review", review, deadline: expiresAt, expiresAt });
  } catch (error) {
    if (!collision(error)) throw error;
    throw new ImportError("This import request was already used. Return to your paste and review it again.", 409);
  }
  return review;
}
