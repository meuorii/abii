import type { ReviewScope, SetupSubject } from "@/lib/quiz/types";

export function resolveReviewScope(subjects: SetupSubject[], scope: ReviewScope, subjectId: string, topicId: string) {
  const subject = subjects.find(item => item.id === subjectId) ?? null;
  const topic = subject?.topics.find(item => item.id === topicId) ?? null;
  return { subject, topic, material: scope === "topic" ? topic : scope === "subject" ? subject : null };
}

function searchable(value: string) {
  return value.normalize("NFD").replace(/\p{Mark}/gu, "").toLocaleLowerCase();
}

export function searchLibrary<T extends { name: string }>(options: readonly T[], query: string) {
  const terms = searchable(query).trim().split(/\s+/);
  return options.filter(option => {
    const name = searchable(option.name);
    return terms.every(term => name.includes(term));
  });
}

export function layoutLibraryMenu(
  anchor: { left: number; width: number; top: number; bottom: number },
  viewport: { left: number; top: number; width: number; height: number },
) {
  const margin = 8;
  const gap = 8;
  const preferredHeight = 320;
  const below = viewport.top + viewport.height - anchor.bottom - margin - gap;
  const aboveSpace = anchor.top - viewport.top - margin - gap;
  const above = below < preferredHeight && aboveSpace > below;
  const width = Math.min(Math.max(anchor.width, 224), viewport.width - margin * 2);
  const left = Math.max(viewport.left + margin, Math.min(anchor.left, viewport.left + viewport.width - margin - width));
  if (Math.max(aboveSpace, below) < 144) {
    return { left, width, above: false, edge: viewport.top + margin, maxHeight: Math.max(0, viewport.height - margin * 2) };
  }
  return {
    left, width, above,
    edge: above ? anchor.top - gap : anchor.bottom + gap,
    maxHeight: Math.max(0, Math.min(preferredHeight, above ? aboveSpace : below)),
  };
}
