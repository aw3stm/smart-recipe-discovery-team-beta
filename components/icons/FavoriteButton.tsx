"use client";

import { useFavorites } from "@/context/FavoritesContext";

interface FavoriteButtonProps {
  recipeId: string;
  recipeTitle: string;
  className?: string;
}

export default function FavoriteButton({
  recipeId,
  recipeTitle,
  className = "",
}: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite, isReady } = useFavorites();

  const isSaved = isFavorite(recipeId);

  return (
    <button
      type="button"
      className={`flex size-11 cursor-pointer items-center justify-center rounded-full bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-default ${className}`}
      aria-label={`Favorite ${recipeTitle}`}
      aria-pressed={isSaved}
      disabled={!isReady}
      onClick={() => toggleFavorite(recipeId)}
    >
      <svg
        className={`size-6 ${isSaved ? "text-[#DE1A86]" : "text-black"}`}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M19.282,1.904c-2.57-.85-5.459.56-7.282,3.266-1.824-2.706-4.712-4.116-7.282-3.266C1.427,2.993-.087,6.582,1.339,10.891c1.425,4.307,10.661,11.453,10.661,11.453,0,0,9.236-7.146,10.661-11.453s-.088-7.897-3.379-8.986h0Z"
          fill={isSaved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeMiterlimit={10}
        />
      </svg>
    </button>
  );
}
