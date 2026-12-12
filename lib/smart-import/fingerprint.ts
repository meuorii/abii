import "server-only";
import { createHash } from "node:crypto";
import { normalizeText, parseEnumeration } from "@/lib/quiz/normalize";
import type { DraftCard } from "./contract";

export type TextCard = Pick<DraftCard, "question" | "answer" | "flashcardType">;
export function fingerprint(card: TextCard) {
  const answer = card.flashcardType === "items"
    ? parseEnumeration(card.answer).map(normalizeText).sort().join("\n")
    : normalizeText(card.answer);
  return createHash("sha256").update(JSON.stringify([normalizeText(card.question), answer])).digest("hex");
}
