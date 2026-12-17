import {
  PANTRY_CATEGORIES,
  isPantryCategory,
  type PantryCategory,
} from "./pantry-categories";

export interface PantryGroup<T> {
  category: PantryCategory;
  items: T[];
}

export function groupPantryItems<T extends { category: string }>(
  items: readonly T[],
): PantryGroup<T>[] {
  const groups = new Map<PantryCategory, T[]>();

  for (const item of items) {
    const category = isPantryCategory(item.category) ? item.category : "Other";

    const existing = groups.get(category);

    if (existing) {
      existing.push(item);
    } else {
      groups.set(category, [item]);
    }
  }

  return PANTRY_CATEGORIES.flatMap((category) => {
    const items = groups.get(category);

    return items ? [{ category, items }] : [];
  });
}
