import Link from "next/link";
import { getAllRecipes } from "@/lib/api";
import FavoritesView from "@/components/recipes/FavoritesView";
import { buttonStyles } from "@/components/ui/Button";

export default async function FavoritesPage() {
  const recipes = await getAllRecipes();

  return (
    <>
      <Link href="/" className={buttonStyles("ghost", "sm")}>
        Back to recipes
      </Link>

      <h1 className="mt-sm">My favourite recipes</h1>

      <FavoritesView recipes={recipes} />
    </>
  );
}
