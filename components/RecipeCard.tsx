import type { Recipe } from "@/types/Recipe";
import Image from "next/image";
import FavoriteButton from "@/components/recipes/FavoriteButton";
import Link from "next/link";
import Badge from "@/components/ui/Badge";

function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <article className="relative">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <div className="relative aspect-7/5 w-full overflow-hidden">
          <div className="absolute top-3 left-0 z-1">
            <Badge variant="category" label={recipe.category} layout="card" />
          </div>

          <FavoriteButton
            recipeId={recipe.id}
            recipeTitle={recipe.title}
            className="absolute top-3 right-3 z-1"
          />
          <Image
            src={recipe.image?.url || "/images/fallback-image.webp"}
            alt={recipe.image?.alt || recipe.title}
            fill
            sizes="(min-width: 72rem) 22.333rem, (min-width: 64rem) calc((100vw - 5rem) / 3), (min-width: 40rem) calc((100vw - 3.5rem) / 2), calc(100vw - 2rem)"
            className="object-cover"
          />
        </div>

        <div className="m-3 space-y-4">
          <h2>
            <Link
              href={`/recipes/${recipe.id}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-black"
            >
              {recipe.title}
            </Link>
          </h2>
          <p className="truncate">{recipe.description}</p>
        </div>

        <div className="mx-3 mt-7 mb-5 flex flex-wrap gap-1.5 sm:gap-3">
          <Badge
            variant="meta"
            icon="clock"
            label={`${recipe.prepTime + recipe.cookTime} min`}
            layout="card"
          />
          <Badge
            variant="meta"
            icon="users"
            label={`${recipe.servings} servings`}
            layout="card"
          />
          <Badge
            variant="meta"
            icon="chef-hat"
            label={recipe.difficulty}
            layout="card"
          />
        </div>
      </div>
    </article>
  );
}

export default RecipeCard;
