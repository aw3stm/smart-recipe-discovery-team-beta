import type { Recipe } from "@/types/Recipe";
import Image from "next/image";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import ClockIcon from "@/components/icons/ClockIcon";
import UsersIcon from "@/components/icons/UsersIcon";
import Badge from "@/components/ui/Badge";
import FavoriteButton from "@/components/recipes/FavoriteButton";
import RecipeComments from "@/components/recipes/RecipeComments";

interface RecipeDetailProps {
  recipe: Recipe;
}

export default function RecipeDetail({ recipe }: RecipeDetailProps) {
  return (
    <div className="space-y-2">
      <Link href="/" className={buttonStyles("ghost", "sm")}>
        Back to recipes
      </Link>

      <article className="space-y-8 rounded-xl bg-foreground p-4 text-text shadow-sm md:p-6">
        <header className="grid gap-6 md:grid-cols-2">
          <div className="relative aspect-7/5 overflow-hidden rounded-xl">
            <Image
              src={recipe.image?.url || "/images/fallback-image.webp"}
              alt={recipe.image?.alt || recipe.title}
              fill
              sizes="(min-width: 72rem) 32.75rem, (min-width: 48rem) calc((100vw - 6.5rem) / 2), calc(100vw - 4rem)"
              className="object-cover"
              loading="eager"
              fetchPriority="high"
            />

            <div className="absolute top-4 left-0 z-1">
              <Badge variant="category" label={recipe.category} layout="card" />
            </div>

            <FavoriteButton
              recipeId={recipe.id}
              recipeTitle={recipe.title}
              className="absolute top-4 right-4 z-1"
            />
          </div>
          <div className="space-y-4">
            <h1 className="text-2xl leading-tight font-bold md:text-3xl">
              {recipe.title}
            </h1>

            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm leading-5">
              <div>
                <dt className="flex items-center gap-1 font-medium">
                  <ClockIcon />
                  Prep time
                </dt>
                <dd>{recipe.prepTime} min</dd>
              </div>

              <div>
                <dt className="flex items-center gap-1 font-medium">
                  <ClockIcon />
                  Cook time
                </dt>
                <dd>{recipe.cookTime} min</dd>
              </div>

              <div>
                <dt className="flex items-center gap-1 font-medium">
                  <UsersIcon />
                  Servings
                </dt>
                <dd>{recipe.servings}</dd>
              </div>
            </dl>

            {recipe.tags.length > 0 && (
              <ul aria-label="Recipe tags" className="flex flex-wrap gap-2">
                {recipe.tags.map((tag, index) => (
                  <li
                    key={`${tag}-${index}`}
                    className="rounded-full bg-secondary px-3 py-1 text-sm leading-5 font-normal text-text"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        <div className="grid gap-8 border-t-2 border-primary pt-6 md:grid-cols-2 lg:border-t-0 lg:pt-0">
          <section aria-labelledby="ingredients-heading">
            <h2
              id="ingredients-heading"
              className="text-2xl leading-8 font-semibold"
            >
              Ingredients
            </h2>

            <ul className="mt-4 space-y-2 text-lg leading-relaxed">
              {recipe.ingredients.map((ingredient, index) => (
                <li
                  key={`${ingredient.name}-${index}`}
                  className="flex items-center justify-between gap-4 rounded-lg border border-border px-2 py-1"
                >
                  <span className="min-w-0 wrap-break-word">
                    {ingredient.name}
                  </span>
                  <span className="shrink-0">
                    {ingredient.quantity} {ingredient.unit}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section
            aria-labelledby="instructions-heading"
            className="border-t-2 border-primary pt-6 md:border-t-0 md:pt-0"
          >
            <h2
              id="instructions-heading"
              className="text-2xl leading-8 font-semibold"
            >
              Instructions
            </h2>

            <ol className="mt-4 list-decimal space-y-4 pl-6 text-lg leading-relaxed marker:font-semibold marker:text-primary-dark">
              {recipe.instructions.map((instruction, index) => (
                <li key={index}>{instruction}</li>
              ))}
            </ol>
          </section>
        </div>
      </article>

      <RecipeComments recipeId={recipe.id} />
    </div>
  );
}
