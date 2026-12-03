"use client";

import { useEffect, useState } from "react";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import { Button } from "@/components/ui/Button";

interface FavoriteButtonProps {
  recipeId: string;
  className?: string;
}

export default function FavoriteButton({
  recipeId,
  className,
}: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    function syncFavorites() {
      setIsFavorite(getFavorites().includes(recipeId));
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
    const nextState = !isFavorite;

    const updatedFavorites = nextState
      ? [...new Set([...favorites, recipeId])]
      : favorites.filter((id) => id !== recipeId);

    if (saveFavorites(updatedFavorites)) {
      window.dispatchEvent(new Event("favorites-changed"));
    }

    setIsFavorite(nextState);
  }

  return (
    <Button
      variant="icon"
      className={className}
      onClick={toggleFavorite}
      aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={isFavorite}
    >
      <svg className="size-6" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M19.282,1.904c-2.57-.85-5.459.56-7.282,3.266-1.824-2.706-4.712-4.116-7.282-3.266C1.427,2.993-.087,6.582,1.339,10.891c1.425,4.307,10.661,11.453,10.661,11.453,0,0,9.236-7.146,10.661-11.453s-.088-7.897-3.379-8.986h0Z"
          fill={isFavorite ? "currentColor" : "none"}
          stroke="currentColor"
          strokeMiterlimit={10}
        />
      </svg>
    </Button>
  );
}
