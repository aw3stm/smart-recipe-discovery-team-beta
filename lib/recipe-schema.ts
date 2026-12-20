import type { Recipe } from "@/types/Recipe";

function toDuration(minutes: unknown): string | undefined {
  if (
    typeof minutes !== "number" ||
    !Number.isSafeInteger(minutes) ||
    minutes < 0
  ) {
    return undefined;
  }

  return `PT${minutes}M`;
}

function getImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function buildRecipeSchema(recipe: Recipe) {
  if (typeof recipe.title !== "string") {
    return null;
  }

  const name = recipe.title.trim();
  const image = getImageUrl(recipe.image?.url);

  if (!name || !image) {
    return null;
  }

  if (
    !Array.isArray(recipe.ingredients) ||
    !Array.isArray(recipe.instructions)
  ) {
    return null;
  }

  for (const ingredient of recipe.ingredients) {
    if (
      !ingredient ||
      typeof ingredient !== "object" ||
      typeof ingredient.name !== "string" ||
      !ingredient.name.trim() ||
      typeof ingredient.quantity !== "number" ||
      !Number.isFinite(ingredient.quantity) ||
      typeof ingredient.unit !== "string"
    ) {
      return null;
    }
  }

  for (const instruction of recipe.instructions) {
    if (typeof instruction !== "string" || !instruction.trim()) {
      return null;
    }
  }

  const prepTime = toDuration(recipe.prepTime);
  const cookTime = toDuration(recipe.cookTime);

  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name,
    image: [image],
    recipeIngredient: recipe.ingredients.map((ingredient) =>
      [ingredient.quantity, ingredient.unit, ingredient.name]
        .filter((value) => value !== "")
        .join(" "),
    ),
    recipeInstructions: recipe.instructions.map((instruction) => ({
      "@type": "HowToStep",
      text: instruction,
    })),
    ...(prepTime !== undefined &&
      cookTime !== undefined && { prepTime, cookTime }),
    ...(Number.isSafeInteger(recipe.servings) &&
      recipe.servings > 0 && {
        recipeYield: String(recipe.servings),
      }),
    ...(typeof recipe.category === "string" &&
      recipe.category.trim() && {
        recipeCategory: recipe.category,
      }),
  };
}
