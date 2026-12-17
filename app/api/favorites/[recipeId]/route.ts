import { NextResponse, type NextRequest } from "next/server";
import { UUID_PATTERN } from "@/lib/api";
import { removeFavorite } from "@/lib/favorites-api";
import {
  favoritesAuth,
  handleFavoritesError,
  json,
  noContent,
} from "@/lib/favorites-route";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ recipeId: string }> },
) {
  const auth = favoritesAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  const { recipeId } = await params;

  if (!UUID_PATTERN.test(recipeId)) {
    return json({ message: "A valid recipe ID is required." }, 400);
  }

  try {
    await removeFavorite(recipeId, auth);

    return noContent();
  } catch (error) {
    return handleFavoritesError(
      error,
      "Could not remove favorite. Please try again.",
    );
  }
}
