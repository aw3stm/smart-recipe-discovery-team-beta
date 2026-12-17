import type {
  Favorite,
  FavoritesResponse,
  Recipe,
  RecipeResponse,
  RecipesResponse,
} from "@/types/Recipe";

const BASE_API = "https://v2.api.noroff.dev/recipe-book/recipes";
// This validates the canonical UUID string format without introducing an additional dependency.

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class RecipeNotFoundError extends Error {
  constructor(id: string) {
    super(`Recipe not found: ${id}`);
    this.name = "RecipeNotFoundError";
  }
}
// Temporary workaround for an upstream API entry containing
// an Imgur album URL instead of a direct image URL.
const BROKEN_IMGUR_URL = "https://imgur.com/a/R9eX4nV";
const FIXED_IMGUR_URL = "https://i.imgur.com/Z3B9xzn.png";

function normalizeRecipe(recipe: Recipe): Recipe {
  if (recipe.image?.url === BROKEN_IMGUR_URL) {
    return {
      ...recipe,
      image: {
        ...recipe.image,
        url: FIXED_IMGUR_URL,
      },
    };
  }

  return recipe;
}

export async function getAllRecipes(): Promise<Recipe[]> {
  const response = await fetch(BASE_API);

  if (!response.ok) {
    throw new Error(`Failed to fetch recipes: ${response.status}`);
  }

  const result: RecipesResponse = await response.json();

  return result.data.map(normalizeRecipe);
}

export async function getSingularRecipe(id: string): Promise<Recipe> {
  if (!UUID_PATTERN.test(id)) {
    throw new RecipeNotFoundError(id);
  }

  const response = await fetch(`${BASE_API}/${id}`);

  if (response.status === 404) {
    throw new RecipeNotFoundError(id);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch recipe ${id}: ${response.status}`);
  }

  const result: RecipeResponse = await response.json();

  return normalizeRecipe(result.data);
}

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";

export interface ApiAuth {
  accessToken: string;
  apiKey: string;
}

export class FavoritesApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "FavoritesApiError";
  }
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
      throw new Error(`Failed to fetch favorites: ${response.status}`);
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
    throw new RecipeNotFoundError(recipeId);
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
