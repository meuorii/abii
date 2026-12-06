import { helpCategories } from "./support-content";

export function resolveHelpSelection(categoryId?: string, guideId?: string) {
  const category = helpCategories.find((item) => item.id === categoryId) ?? helpCategories[0];
  const guide = category.guides.find((item) => item.id === guideId) ?? category.guides[0];
  return { category, guide };
}
