"use client";

import { useState } from "react";
import { useFavorites } from "@/context/FavoritesContext";
import { Button } from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

interface FavoriteButtonProps {
  recipeId: string;
  recipeTitle: string;
  className?: string;
}

export default function FavoriteButton({
  recipeId,
  recipeTitle,
  className,
}: FavoriteButtonProps) {
  const { favoriteIds, isLoading, pendingIds, toggleFavorite } = useFavorites();
  const [error, setError] = useState<string | null>(null);
  const isFavorite = favoriteIds.includes(recipeId);

  async function handleClick() {
    const saved = await toggleFavorite(recipeId);

    setError(saved ? null : "Could not update favorites. Please try again.");
  }

  return (
    <>
      <Button
        variant="icon"
        className={`bg-clip-content p-0.5! shadow-none! ${className ?? ""}`}
        onClick={handleClick}
        disabled={isLoading || pendingIds.includes(recipeId)}
        aria-label={`Favorite ${recipeTitle}`}
        aria-pressed={isFavorite}
      >
        <svg
          className={`size-6 ${isFavorite ? "text-primary" : "text-text"}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M19.282,1.904c-2.57-.85-5.459.56-7.282,3.266-1.824-2.706-4.712-4.116-7.282-3.266C1.427,2.993-.087,6.582,1.339,10.891c1.425,4.307,10.661,11.453,10.661,11.453,0,0,9.236-7.146,10.661-11.453s-.088-7.897-3.379-8.986h0Z"
            fill={isFavorite ? "currentColor" : "none"}
            stroke="currentColor"
            strokeMiterlimit={10}
          />
        </svg>
      </Button>

      {error && (
        <div className="absolute inset-x-3 top-16 z-2">
          <Alert variant="error" message={error} />
        </div>
      )}
    </>
  );
}
