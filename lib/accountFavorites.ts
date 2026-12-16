import type { Recipe } from "@/types/Recipe";
import { FavoritesApiError } from "./api";

const FAVORITES_ROUTE = "/api/favorites";

async function failure(response: Response, fallback: string) {
  const data: unknown = await response.json().catch(() => null);
  const message =
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
      ? data.message
      : fallback;

  return new FavoritesApiError(message, response.status);
}

export async function fetchAccountFavorites(): Promise<Recipe[]> {
  const response = await fetch(FAVORITES_ROUTE);

  if (!response.ok) {
    throw await failure(
      response,
      "Could not load favorites. Please try again.",
    );
  }

  const result: { data: Recipe[] } = await response.json();

  return result.data;
}

export async function saveAccountFavorite(recipeId: string): Promise<void> {
  const response = await fetch(FAVORITES_ROUTE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipeId }),
  });

  if (!response.ok) {
    throw await failure(response, "Could not save favorite. Please try again.");
  }
}

export async function removeAccountFavorite(recipeId: string): Promise<void> {
  const response = await fetch(`${FAVORITES_ROUTE}/${recipeId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw await failure(
      response,
      "Could not remove favorite. Please try again.",
    );
  }
}
