import type { ExplanationMode } from "./learning-support";
import type { ChoiceConfig } from "./flashcard-choices";

export const MATERIALS_PAGE_SIZE = 8;
export const FLASHCARDS_PAGE_SIZE = 10;

export function resetCollectionPage<T extends object>(patch: T) {
  return { ...patch, page: 1 };
}

export type SubjectItem = {
  id: string;
  name: string;
  subjectFolderId: string | null;
  flashcardCount: number;
  topicCount: number;
};

export type FolderOption = { id: string; name: string };
export type FolderItem = FolderOption & { description: string; updatedAt: string; subjectCount: number };
export type FlashcardItem = ChoiceConfig & {
  id: string;
  topicId: string | null;
  topicName: string | null;
  flashcardType: "standard" | "items";
  question: string;
  answer: string;
  hint: string;
  explanation?: string;
  explanationMode?: ExplanationMode;
};

export function byName<T extends { id: string; name: string }>(a: T, b: T) {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

export function searchSubjects(items: SubjectItem[], query: string, folder: string, descending: boolean) {
  const term = query.trim().toLowerCase();
  return items.filter(item => item.name.toLowerCase().includes(term) && (
    folder === "all" || (folder === "none" ? !item.subjectFolderId : folder === item.subjectFolderId)
  )).sort((a, b) => descending ? byName(b, a) : byName(a, b));
}

export function flashcardCollectionHref(subjectId: string, topicId?: string) {
  return topicId ? `/subjects/${subjectId}/topics/${topicId}` : `/subjects/${subjectId}?tab=flashcards`;
}

export function flashcardEditorHref(subjectId: string, topicId?: string, cardId?: string) {
  const action = cardId ? `${cardId}/edit` : "new";
  return `/subjects/${subjectId}/flashcards/${action}${topicId ? `?topicId=${topicId}` : ""}`;
}
