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

  const recipeSchema = buildRecipeSchema(recipe);

  return (
    <>
      {recipeSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(recipeSchema).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <RecipeDetail recipe={recipe} />
    </>
  );
}
