import type { Recipe } from "@/types/Recipe";
import { FavoritesApiError } from "./favorites-error";
import { isRecipe, isRecord } from "./favorites-response";
import { getFavorites, saveFavorites } from "./favorites";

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

function invalidResponse() {
  return new FavoritesApiError("Invalid favorites response.", 502);
}

export async function fetchAccountFavorites(): Promise<Recipe[]> {
  const response = await fetch(FAVORITES_ROUTE, { cache: "no-store" });

  if (!response.ok) {
    throw await failure(
      response,
      "Could not load favorites. Please try again.",
    );
  }

  const result: unknown = await response.json().catch(() => null);

  if (
    !isRecord(result) ||
    !Array.isArray(result.data) ||
    !result.data.every(isRecipe)
  ) {
    throw invalidResponse();
  }

  return result.data;
}

export async function saveAccountFavorite(
  recipeId: string,
): Promise<Recipe | null> {
  const response = await fetch(FAVORITES_ROUTE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipeId }),
  });

  if (!response.ok) {
    throw await failure(response, "Could not save favorite. Please try again.");
  }

  if (response.status === 204) {
    return null;
  }

  const result: unknown = await response.json().catch(() => null);

  if (!isRecord(result) || !isRecipe(result.data)) {
    throw invalidResponse();
  }

  return result.data;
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

export async function moveLocalFavoritesToAccount(): Promise<void> {
  const ids = getFavorites();

  if (!ids || ids.length === 0) {
    return;
  }

  const moved: string[] = [];

  // One at a time, so a long local list does not hit the API rate limit.
  for (const id of ids) {
    try {
      await saveAccountFavorite(id);
      moved.push(id);
    } catch (error) {
      // A recipe that no longer exists can never move, so stop retrying it.
      if (error instanceof FavoritesApiError && error.status === 404) {
        moved.push(id);
      }
    }
  }

  const current = getFavorites();

  if (current) {
    saveFavorites(current.filter((id) => !moved.includes(id)));
  }
}
