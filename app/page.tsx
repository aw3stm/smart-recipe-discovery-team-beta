import { getAllRecipes } from "@/lib/api";
import RecipeExplorer from "@/components/recipes/RecipeExplorer";

export default async function Home() {
  const recipes = await getAllRecipes();

  return (
    <>
      <h1>FlavorCraft</h1>
      <p>Smart Recipe Discovery</p>

      <section aria-labelledby="recipes-heading" className="mt-8">
        <h2 id="recipes-heading">Explore recipes</h2>

        {recipes.length === 0 ? (
          <p>No recipes available.</p>
        ) : (
          <RecipeExplorer recipes={recipes} />
        )}
      </section>
    </>
  );
}
