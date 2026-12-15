import type { GenerationPreferences } from "@/lib/smart-import/generation-policy";
import type { DraftCard, Review, SaveResult, Stage } from "@/lib/smart-import/contract";

const formats = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export function checkFile(file: File, fileMB: number) {
  const extension = file.name.match(/\.(pdf|pptx|docx)$/i)?.[1].toLowerCase() as keyof typeof formats | undefined;
  if (!extension || (file.type && file.type !== "application/octet-stream" && file.type !== formats[extension])) {
    return "Choose a PDF, Word DOCX or PowerPoint PPTX file with the correct extension.";
  }
  if (file.name.length > 255 || /[\\/\p{Cc}]/u.test(file.name)) return "Rename this file with a shorter, plain filename.";
  if (!file.size) return "This file is empty. Choose a document with readable text.";
  if (file.size > fileMB * 1_000_000) return `Choose a smaller file. The limit is ${fileMB} MB.`;
}

export function selectedAfterCheck(cards: DraftCard[], previous?: { cards: DraftCard[]; selected: Set<string> }) {
  const before = new Map(previous?.cards.map(card => [card.id, card.duplicate]));
  return new Set(cards.filter(card => !card.supportIssue && card.duplicate !== "exact" &&
    (card.duplicate !== "potential" || before.get(card.id) === "potential") &&
    (!previous || previous.selected.has(card.id))).map(card => card.id));
}

export const stages = {
  uploading: "Uploading document",
  extracting: "Extracting content",
  generating: "Generating flashcards",
  validating: "Validating flashcards",
} satisfies Record<Stage, string>;
export type { Stage };
type Snapshot = { stage: Stage } | { review: Review } | { result: SaveResult };

export class ImportFailure extends Error {
  constructor(message: string, readonly status = 0) { super(message); }
}

export function failure(cause: unknown) {
  return cause instanceof ImportFailure ? cause.message : "The connection was interrupted. Check your connection and try again.";
}

async function checked(response: Response) {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ImportFailure(data?.error || (response.status === 413 ? "This file is too large. Choose a smaller file." :
      "Abii could not complete this request. Please try again."), response.status);
  }
  return response;
}

export async function generate(url: string, file: File, signal: AbortSignal, report: (stage: Stage) => void, preferences: GenerationPreferences = { hints: true, explanations: true }): Promise<Review> {
  const response = await checked(await fetch(url + "&action=generate", {
    method: "POST", body: file, signal,
    headers: { "Content-Type": file.type || "application/octet-stream", "X-File-Name": encodeURIComponent(file.name), "X-Import-Consent": "yes", "X-Generation-Mode": preferences.exam ? "exam" : "standard", "X-Include-Hints": String(preferences.hints), "X-Include-Explanations": String(preferences.explanations) },
  }));
  if (!response.body) throw new ImportFailure("No response arrived. Reconnect to check the import.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffered = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      const lines = (buffered + (value ?? "")).split("\n");
      buffered = done ? "" : lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const data = JSON.parse(line);
        if (data.error) throw new ImportFailure(data.error, 422);
        if (data.review) return data.review;
        if (Object.hasOwn(stages, data.stage)) report(data.stage);
      }
      if (done) throw new ImportFailure("The response ended early. Reconnect to check the import.");
    }
  } finally { reader.releaseLock(); }
}

export async function reconnect(url: string): Promise<Snapshot> {
  const response = await checked(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) }));
  const data = await response.json();
  if (!data.review && !data.result && !Object.hasOwn(stages, data.stage)) {
    throw new ImportFailure("The import status could not be verified. Check again.");
  }
  return data;
}

export async function abandon(url: string) {
  await checked(await fetch(url, { method: "DELETE", signal: AbortSignal.timeout(15_000) }));
}

export async function submitCards(url: string, action: "check", cards: DraftCard[]): Promise<DraftCard[]>;
export async function submitCards(url: string, action: "save", cards: DraftCard[]): Promise<SaveResult>;
export async function submitCards(url: string, action: "save" | "check", cards: DraftCard[]) {
  const response = await checked(await fetch(url + "&action=" + action, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cards: cards.map(({ id, question, answer, flashcardType, hint, explanation, explanationMode, choiceMode, customDistractors, supportedReviewTypes }) => ({ id, question, answer, flashcardType, hint, explanation, explanationMode, choiceMode, customDistractors, supportedReviewTypes })) }),
    signal: AbortSignal.timeout(110_000),
  }));
  const data = await response.json();
  if (action === "check" && Array.isArray(data.cards)) return data.cards;
  if (action === "save" && data.result) return data.result;
  throw new ImportFailure("Abii could not confirm the result. Please retry.");
}

export async function preparePaste(url: string, text: string, format: import("@/lib/smart-import/paste-parser").PasteFormat,
  excludeInvalid: boolean, signal: AbortSignal): Promise<Review> {
  const response = await checked(await fetch(url + "&action=paste", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, format, excludeInvalid }), signal,
  }));
  const data = await response.json();
  if (data.review?.paste) return data.review;
  throw new ImportFailure("Could not confirm the paste preview. Try again.");
}
