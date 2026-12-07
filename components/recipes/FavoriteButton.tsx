"use client";

import { useEffect, useState } from "react";
import { getFavorites, saveFavorites } from "@/lib/favorites";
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
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function syncFavorites() {
      const favorites = getFavorites();

      if (favorites !== null) {
        setIsFavorite(favorites.includes(recipeId));
      }
    }

    syncFavorites();

    window.addEventListener("storage", syncFavorites);
    window.addEventListener("favorites-changed", syncFavorites);

    return () => {
      window.removeEventListener("storage", syncFavorites);
      window.removeEventListener("favorites-changed", syncFavorites);
    };
  }, [recipeId]);

  function toggleFavorite() {
    const favorites = getFavorites();

    if (favorites === null) {
      setError("Could not update favorites. Please try again.");
      return;
    }

    const nextState = !favorites.includes(recipeId);

    const updatedFavorites = nextState
      ? [...new Set([...favorites, recipeId])]
      : favorites.filter((id) => id !== recipeId);

    if (!saveFavorites(updatedFavorites)) {
      setError("Could not update favorites. Please try again.");
      return;
    }

    setError(null);
    setIsFavorite(nextState);
    window.dispatchEvent(new Event("favorites-changed"));
  }

  return (
    <>
      <Button
        variant="icon"
        className={`bg-clip-content p-0.5! shadow-none! ${className ?? ""}`}
        onClick={toggleFavorite}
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
