import type { DraftCard, Review, SaveResult, Stage } from "@/lib/smart-import/contract";

export function selectedAfterCheck(cards: DraftCard[], previous?: { cards: DraftCard[]; selected: Set<string> }) {
  const before = new Map(previous?.cards.map(card => [card.id, card.duplicate]));
  return new Set(cards.filter(card => !card.supportIssue && card.duplicate !== "exact" &&
    (card.duplicate !== "potential" || before.get(card.id) === "potential") &&
    (!previous || previous.selected.has(card.id))).map(card => card.id));
}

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
