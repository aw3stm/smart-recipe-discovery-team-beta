import "server-only";

import type { Recipe } from "@/types/Recipe";
import { normalizeRecipe, UUID_PATTERN } from "./api";
import { FavoritesApiError } from "./favorites-error";
import { isRecipe, isRecord } from "./favorites-response";

export { FavoritesApiError };

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";
const PAGE_LIMIT = 100;
const MAX_PAGES = 100;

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

function invalidResponse() {
  return new FavoritesApiError("Invalid favorites API response.", 502);
}

function favoriteRecipe(value: unknown): Recipe {
  if (!isRecord(value) || !isRecipe(value.recipe)) {
    throw invalidResponse();
  }

  return normalizeRecipe(value.recipe);
}

export async function getFavorites(auth: ApiAuth): Promise<Recipe[]> {
  const recipes: Recipe[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(
      `${FAVORITES_API}?page=${page}&limit=${PAGE_LIMIT}`,
      { cache: "no-store", headers: authHeaders(auth) },
    );

    if (!response.ok) {
      throw new FavoritesApiError(
        `Failed to fetch favorites: ${response.status}`,
        response.status,
      );
    }

    const result: unknown = await response.json().catch(() => null);

    if (
      !isRecord(result) ||
      !Array.isArray(result.data) ||
      !isRecord(result.meta) ||
      typeof result.meta.isLastPage !== "boolean" ||
      result.meta.currentPage !== page
    ) {
      throw invalidResponse();
    }

    recipes.push(...result.data.map(favoriteRecipe));

    if (result.meta.isLastPage || result.data.length === 0) {
      return recipes;
    }
  }

  throw invalidResponse();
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

  const result: unknown = await response.json().catch(() => null);

  if (!isRecord(result)) {
    throw invalidResponse();
  }

  return favoriteRecipe(result.data);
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
