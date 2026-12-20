"use client";

import Link from "next/link";
import type { Recipe } from "@/types/Recipe";
import { useFavorites } from "@/context/FavoritesContext";
import RecipeCard from "@/components/RecipeCard";
import RecipeGrid from "@/components/RecipeGrid";
import EmptyState from "@/components/states/EmptyState";
import LoadingState from "@/components/states/LoadingState";
import ErrorState from "@/components/states/ErrorState";

interface FavoritesViewProps {
  recipes: Recipe[];
}

export default function FavoritesView({ recipes }: FavoritesViewProps) {
  const {
    favoriteIds,
    favoriteRecipes,
    isLoading,
    error,
    loginRequired,
    retry,
  } = useFavorites();

  if (isLoading) {
    return <LoadingState message="Loading favorites..." />;
  }

  if (error) {
    return (
      <div className="mt-8 space-y-4">
        <ErrorState message={error} onRetry={retry} />

        {loginRequired && (
          <Link
            href="/login"
            className="inline-flex min-h-11 min-w-11 items-center font-medium text-primary-dark underline"
          >
            Log in again
          </Link>
        )}
      </div>
    );
  }

  const savedIds = new Set(favoriteIds);

  // Logged out, saved IDs are matched against the recipes on the page.
  const shownRecipes =
    favoriteRecipes ?? recipes.filter((recipe) => savedIds.has(recipe.id));

  if (shownRecipes.length === 0) {
    return (
      <div className="mt-8 space-y-4">
        <EmptyState
          message={
            favoriteIds.length === 0
              ? "No favorites yet"
              : "Your saved recipes are currently unavailable."
          }
        />

        <Link href="/" className="underline">
          Browse recipes
        </Link>
      </div>
    );
  }

  return (
    <section aria-label="Saved recipes" className="mt-8">
      <RecipeGrid>
        {shownRecipes.map((recipe, index) => (
          <li key={recipe.id}>
            <RecipeCard recipe={recipe} prioritizeImage={index === 0} />
          </li>
        ))}
      </RecipeGrid>
    </section>
  );
}
