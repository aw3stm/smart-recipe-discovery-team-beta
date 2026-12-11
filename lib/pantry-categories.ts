export const PANTRY_CATEGORIES = [
  "Produce",
  "Dairy",
  "Protein",
  "Grain",
  "Condiment",
  "Other",
] as const;

export type PantryCategory = (typeof PANTRY_CATEGORIES)[number];

export function isPantryCategory(value: unknown): value is PantryCategory {
  return PANTRY_CATEGORIES.some((category) => category === value);
}
