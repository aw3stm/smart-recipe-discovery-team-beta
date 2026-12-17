import "server-only";

import type { Favorite, FavoritesResponse, Recipe } from "@/types/Recipe";
import { normalizeRecipe, UUID_PATTERN } from "./api";
import { FavoritesApiError } from "./favorites-error";

export { FavoritesApiError };

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";

export interface ApiAuth {
  accessToken: string;
  apiKey: string;
}

function authHeaders({ accessToken, apiKey }: ApiAuth) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "X-Noroff-API-Key": apiKey,
  };
}

export async function getFavorites(auth: ApiAuth): Promise<Recipe[]> {
  const recipes: Recipe[] = [];
  let page = 1;
  let isLastPage = false;

  while (!isLastPage) {
    const response = await fetch(`${FAVORITES_API}?page=${page}`, {
      cache: "no-store",
      headers: authHeaders(auth),
    });

    if (!response.ok) {
      throw new FavoritesApiError(
        `Failed to fetch favorites: ${response.status}`,
        response.status,
      );
    }

    const result: FavoritesResponse = await response.json();

    recipes.push(
      ...result.data.map((favorite) => normalizeRecipe(favorite.recipe)),
    );
    isLastPage = result.meta?.isLastPage !== false || result.data.length === 0;
    page++;
  }

  return recipes;
}

export async function addFavorite(
  recipeId: string,
  auth: ApiAuth,
): Promise<Recipe | null> {
  const response = await fetch(FAVORITES_API, {
    cache: "no-store",
    method: "POST",
    headers: { ...authHeaders(auth), "Content-Type": "application/json" },
    body: JSON.stringify({ recipeId }),
  });

  if (response.status === 409) {
    return null;
  }

  if (!response.ok) {
    throw new FavoritesApiError(
      `Failed to add favorite ${recipeId}: ${response.status}`,
      response.status,
    );
  }

  const result: { data: Favorite } = await response.json();

  return normalizeRecipe(result.data.recipe);
}

export async function removeFavorite(
  recipeId: string,
  auth: ApiAuth,
): Promise<void> {
  if (!UUID_PATTERN.test(recipeId)) {
    throw new FavoritesApiError(`Invalid recipe ID: ${recipeId}`, 400);
  }

  const response = await fetch(`${FAVORITES_API}/${recipeId}`, {
    cache: "no-store",
    method: "DELETE",
    headers: authHeaders(auth),
  });

  if (!response.ok && response.status !== 404) {
    throw new FavoritesApiError(
      `Failed to remove favorite ${recipeId}: ${response.status}`,
      response.status,
    );
  }
}
