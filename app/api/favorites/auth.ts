import { NextResponse, type NextRequest } from "next/server";
import type { ApiAuth } from "@/lib/api";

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
