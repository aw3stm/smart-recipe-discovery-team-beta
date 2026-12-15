import { NextResponse, type NextRequest } from "next/server";
import { removeFavorite, UUID_PATTERN } from "@/lib/api";
import { favoritesAuth } from "../auth";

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
    return NextResponse.json(
      { message: "A valid recipe ID is required." },
      { status: 400 },
    );
  }

  try {
    await removeFavorite(recipeId, auth);

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: "Could not remove favorite. Please try again." },
      { status: 502 },
    );
  }
}
