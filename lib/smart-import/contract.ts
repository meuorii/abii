import type { ExplanationMode } from "@/lib/subjects/learning-support";
import type { ChoiceConfig } from "@/lib/subjects/flashcard-choices";

export type DraftCard = ChoiceConfig & {
  id: string;
  unverifiedSupport?: ("hint" | "explanation")[];
  supportIssue?: { field: "hint" | "explanation"; error: string; grounding?: true };
  hint?: string;
  explanation?: string;
  explanationMode?: ExplanationMode;
  question: string;
  answer: string;
  flashcardType: "standard" | "items";
  source: string;
  excerpt: string;
  duplicate: "exact" | "potential" | null;
};
export type Review = {
  paste?: true;
  filename: string;
  cards: DraftCard[];
  generated: number;
  duplicates: number;
  skipped: number;
  warnings: string[];
  expiresAt: string;
};
export type SaveResult = { saved: number; skipped: number; failed: number };
export type Stage = "uploading" | "extracting" | "generating" | "validating";
