import { NextResponse, type NextRequest } from "next/server";
import { FavoritesApiError, type ApiAuth } from "@/lib/api";

export function favoritesAuth(request: NextRequest): ApiAuth | NextResponse {
  const accessToken = request.cookies.get("accessToken")?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Not logged in." }, { status: 401 });
  }

  const apiKey = process.env.NOROFF_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { message: "Favorites are not configured." },
      { status: 500 },
    );
  }

  return { accessToken, apiKey };
}

export function favoritesFailure(error: unknown, message: string) {
  if (
    error instanceof FavoritesApiError &&
    (error.status === 401 || error.status === 403)
  ) {
    return NextResponse.json({ message: "Not logged in." }, { status: 401 });
  }

  return NextResponse.json({ message }, { status: 502 });
}
