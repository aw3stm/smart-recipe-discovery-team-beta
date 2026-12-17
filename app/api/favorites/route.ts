import { NextResponse, type NextRequest } from "next/server";
import { UUID_PATTERN } from "@/lib/api";
import { addFavorite, getFavorites } from "@/lib/favorites-api";
import {
  favoritesAuth,
  handleFavoritesError,
  json,
  noContent,
} from "@/lib/favorites-route";

export async function GET(request: NextRequest) {
  const auth = favoritesAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  try {
    const recipes = await getFavorites(auth);

    return json({ data: recipes });
  } catch (error) {
    return handleFavoritesError(
      error,
      "Could not load favorites. Please try again.",
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = favoritesAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  const recipeId = await readRecipeId(request);

  if (!recipeId) {
    return json({ message: "A valid recipeId is required." }, 400);
  }

  try {
    const recipe = await addFavorite(recipeId, auth);

    if (!recipe) {
      return noContent();
    }

    return json({ data: recipe }, 201);
  } catch (error) {
    return handleFavoritesError(
      error,
      "Could not save favorite. Please try again.",
    );
  }
}

async function readRecipeId(request: NextRequest): Promise<string | null> {
  const body: unknown = await request.json().catch(() => null);

  if (
    typeof body !== "object" ||
    body === null ||
    !("recipeId" in body) ||
    typeof body.recipeId !== "string" ||
    !UUID_PATTERN.test(body.recipeId)
  ) {
    return null;
  }

  return body.recipeId;
}
