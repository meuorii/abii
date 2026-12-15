export type DraftCard = {
  id: string;
  supportIssue?: { field: "hint" | "explanation"; error: string };
  hint?: string;
  explanation?: string;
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
