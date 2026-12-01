import type { Recipe } from "@/types/Recipe";
import Image from "next/image";
import Link from "next/link";

interface RecipeDetailProps {
  recipe: Recipe;
}

export default function RecipeDetail({ recipe }: RecipeDetailProps) {
  return (
    <article className="space-y-8 rounded-xl bg-white p-4 text-black shadow-sm md:p-6">
      <Link
        href="/"
        className="inline-block rounded-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        Back to recipes
      </Link>

      <header className="grid gap-6 md:grid-cols-2">
        <div className="relative aspect-7/5 overflow-hidden rounded-xl">
          <Image
            src={recipe.image?.url || "/images/fallback-image.webp"}
            alt={recipe.image?.alt || recipe.title}
            fill
            sizes="(min-width: 72rem) 32.75rem, (min-width: 48rem) calc((100vw - 6.5rem) / 2), calc(100vw - 4rem)"
            className="object-cover"
          />
        </div>

        <div className="space-y-4">
          <h1 className="text-[2rem] leading-10 font-bold md:text-[2.5rem] md:leading-12">
            {recipe.title}
          </h1>

          <dl className="flex flex-wrap gap-6 text-base leading-6">
            <div>
              <dt className="font-medium">Prep time</dt>
              <dd>{recipe.prepTime} min</dd>
            </div>

            <div>
              <dt className="font-medium">Cook time</dt>
              <dd>{recipe.cookTime} min</dd>
            </div>

            <div>
              <dt className="font-medium">Servings</dt>
              <dd>{recipe.servings}</dd>
            </div>
          </dl>

          {recipe.tags.length > 0 && (
            <ul aria-label="Recipe tags" className="flex flex-wrap gap-2">
              {recipe.tags.map((tag, index) => (
                <li
                  key={`${tag}-${index}`}
                  className="rounded-full bg-[#FCE8F3] px-3 py-1 text-sm leading-5 font-normal text-black"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <div className="grid gap-8 border-t-2 border-[#DE1A86] pt-6 md:grid-cols-2 lg:border-t-0 lg:pt-0">
        <section aria-labelledby="ingredients-heading">
          <h2
            id="ingredients-heading"
            className="text-[2rem] leading-10 font-semibold"
          >
            Ingredients
          </h2>

          <ul className="mt-4 space-y-3 text-lg leading-relaxed">
            {recipe.ingredients.map((ingredient, index) => (
              <li key={`${ingredient.name}-${index}`}>
                {ingredient.quantity} {ingredient.unit} {ingredient.name}
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="instructions-heading"
          className="border-t-2 border-[#DE1A86] pt-6 md:border-t-0 md:pt-0"
        >
          <h2
            id="instructions-heading"
            className="text-[2rem] leading-10 font-semibold"
          >
            Instructions
          </h2>

          <ol className="mt-4 list-decimal space-y-4 pl-6 text-lg leading-relaxed marker:font-semibold marker:text-[#DE1A86]">
            {recipe.instructions.map((instruction, index) => (
              <li key={index}>{instruction}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
