import type { Recipe } from "@/types/Recipe";

export interface RecipeFilterValues {
  query: string;
  category: string;
  tag: string;
}

function normalise(value: string) {
  return value.trim().toLowerCase();
}

export function getFilterOptions(values: string[]): string[] {
  const uniqueValues = new Set(values.map(normalise).filter(Boolean));

  return [...uniqueValues]
    .sort()
    .map((value) => value.charAt(0).toUpperCase() + value.slice(1));
}

export function filterRecipes(
  recipes: Recipe[],
  { query, category, tag }: RecipeFilterValues,
): Recipe[] {
  return recipes.filter((recipe) => {
    const matchesQuery = [recipe.title, recipe.description].some((text) =>
      normalise(text).includes(normalise(query)),
    );
    const matchesCategory =
      !category || normalise(recipe.category) === normalise(category);
    const matchesTag =
      !tag || recipe.tags.some((item) => normalise(item) === normalise(tag));

    return matchesQuery && matchesCategory && matchesTag;
  });
}
