"use client";

import type { Recipe } from "@/types/Recipe";
import Image from "next/image";
import { useState } from "react";
import FavoriteButton from "@/components/recipes/FavoriteButton";
import Link from "next/link";
import Badge from "@/components/ui/Badge";

const FALLBACK_IMAGE = "/images/fallback-image.webp";

interface RecipeCardProps {
  recipe: Recipe;
  prioritizeImage?: boolean;
}

function RecipeCard({ recipe, prioritizeImage = false }: RecipeCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageSrc = imageFailed
    ? FALLBACK_IMAGE
    : recipe.image?.url || FALLBACK_IMAGE;

  return (
    <article className="relative h-full">
      <div className="flex h-full flex-col overflow-hidden rounded-xl bg-foreground shadow-sm">
        <div className="relative aspect-7/5 w-full shrink-0 overflow-hidden">
          <div className="absolute top-4 left-0 z-1">
            <Badge variant="category" label={recipe.category} layout="card" />
          </div>

          <FavoriteButton
            recipeId={recipe.id}
            recipeTitle={recipe.title}
            className="absolute top-3 right-3 z-1"
          />

          <Image
            src={imageSrc}
            alt={recipe.image?.alt || recipe.title}
            fill
            sizes="(min-width: 72rem) 22.333rem, (min-width: 64rem) calc((100vw - 5rem) / 3), (min-width: 40rem) calc((100vw - 3.5rem) / 2), calc(100vw - 2rem)"
            className="object-cover"
            quality={60}
            loading={prioritizeImage ? "eager" : "lazy"}
            fetchPriority={prioritizeImage ? "high" : "auto"}
            onError={() => setImageFailed(true)}
          />
        </div>

        <div className="flex flex-1 flex-col gap-4 p-lg">
          {/* Ticket specifies 24px/32px; H3 tokens use 18px/26px mobile and 20px/28px desktop. */}
          <h2 className="text-2xl leading-8 font-semibold">
            <Link
              href={`/recipes/${recipe.id}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-text"
            >
              {recipe.title}
            </Link>
          </h2>
          <p className="truncate">{recipe.description}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-xl">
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
      </div>
    </article>
  );
}

export default RecipeCard;
