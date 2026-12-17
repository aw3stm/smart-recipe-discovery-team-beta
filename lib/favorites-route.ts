import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { FavoritesApiError, type ApiAuth } from "./favorites-api";

const NO_STORE = { "Cache-Control": "private, no-store" };

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export function noContent() {
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}

export function favoritesAuth(request: NextRequest): ApiAuth | NextResponse {
  const accessToken = request.cookies.get("accessToken")?.value;

  if (!accessToken) {
    return json({ message: "Not logged in." }, 401);
  }

  const apiKey = process.env.NOROFF_API_KEY;

  if (!apiKey) {
    return json({ message: "Favorites are not configured." }, 500);
  }

  return { accessToken, apiKey };
}

export function handleFavoritesError(error: unknown, fallbackMessage: string) {
  if (error instanceof FavoritesApiError) {
    switch (error.status) {
      case 400:
        return json({ message: "Invalid favorites request." }, 400);
      case 401:
        return json({ message: "Please log in again." }, 401);
      case 403:
        return json({ message: "Favorites access denied." }, 403);
      case 404:
        return json({ message: "Recipe not found." }, 404);
      case 429:
        return json(
          { message: "Too many requests. Please try again later." },
          429,
        );
    }
  }

  return json({ message: fallbackMessage }, 502);
}
