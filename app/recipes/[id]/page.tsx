import { getSingularRecipe, RecipeNotFoundError } from "@/lib/api";
import { notFound } from "next/navigation";
import type { Recipe } from "@/types/Recipe";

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

  return (
    <article>
      <h1>{recipe.title}</h1>
      <p>{recipe.description}</p>
    </article>
  );
}
