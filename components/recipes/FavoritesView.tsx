"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { Recipe } from "@/types/Recipe";
import { getFavorites } from "@/lib/favorites";
import RecipeCard from "@/components/RecipeCard";
import RecipeGrid from "@/components/RecipeGrid";
import EmptyState from "@/components/states/EmptyState";
import LoadingState from "@/components/states/LoadingState";
import ErrorState from "@/components/states/ErrorState";

interface FavoritesViewProps {
  recipes: Recipe[];
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("favorites-changed", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("favorites-changed", callback);
  };
}

function getSnapshot(): string | null {
  const favorites = getFavorites();

  return favorites === null ? null : JSON.stringify(favorites);
}

function getServerSnapshot(): undefined {
  return undefined;
}

function retryFavorites() {
  window.dispatchEvent(new Event("favorites-changed"));
}

export default function FavoritesView({ recipes }: FavoritesViewProps) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  if (snapshot === undefined) {
    return <LoadingState message="Loading favorites..." />;
  }

  if (snapshot === null) {
    return (
      <ErrorState
        message="Could not load favorites. Please try again."
        onRetry={retryFavorites}
      />
    );
  }

  const favoriteIds: string[] = JSON.parse(snapshot);
  const savedIds = new Set(favoriteIds);

  const favoriteRecipes = recipes.filter((recipe) => savedIds.has(recipe.id));

  if (favoriteRecipes.length === 0) {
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
        {favoriteRecipes.map((recipe, index) => (
          <li key={recipe.id}>
            <RecipeCard recipe={recipe} prioritizeImage={index === 0} />
          </li>
        ))}
      </RecipeGrid>
    </section>
  );
}
