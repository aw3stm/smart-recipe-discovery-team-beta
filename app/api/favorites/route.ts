import { NextResponse, type NextRequest } from "next/server";
import { addFavorite, getFavorites, UUID_PATTERN } from "@/lib/api";
import { favoritesAuth, favoritesFailure } from "./auth";

export async function GET(request: NextRequest) {
  const auth = favoritesAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  try {
    const recipes = await getFavorites(auth);

    return NextResponse.json({ data: recipes });
  } catch {
    return NextResponse.json(
      { message: "Could not load favorites. Please try again." },
      { status: 502 },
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
    return NextResponse.json(
      { message: "A valid recipeId is required." },
      { status: 400 },
    );
  }

  try {
    const recipe = await addFavorite(recipeId, auth);

    if (!recipe) {
      return new NextResponse(null, { status: 204 });
    }

    return NextResponse.json({ data: recipe }, { status: 201 });
  } catch (error) {
    return favoritesFailure(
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
