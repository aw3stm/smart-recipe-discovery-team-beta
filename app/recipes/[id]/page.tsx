import { getSingularRecipe, RecipeNotFoundError } from "@/lib/api";
import { notFound } from "next/navigation";
import type { Recipe } from "@/types/Recipe";
import RecipeDetail from "@/components/recipes/RecipeDetail";
import { buildRecipeSchema } from "@/lib/recipe-schema";

export default async function RecipePage({
  params,
}: PageProps<"/recipes/[id]">) {
  const { id } = await params;

  let recipe: Recipe;

  try {
    recipe = await getSingularRecipe(id);
  } catch (error) {
    if (error instanceof RecipeNotFoundError) {
      notFound();
    }

    throw error;
  }

  let recipeJsonLd: string | undefined;

  try {
    const recipeSchema = buildRecipeSchema(recipe);
    if (recipeSchema) {
      recipeJsonLd = JSON.stringify(recipeSchema).replace(/</g, "\\u003c");
    }
  } catch {
    // Structured data is optional and must not prevent the recipe from rendering.
    recipeJsonLd = undefined;
  }

  return (
    <>
      {recipeJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: recipeJsonLd,
          }}
        />
      )}

      <RecipeDetail recipe={recipe} />
    </>
  );
}
