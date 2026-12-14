import { NextResponse, type NextRequest } from "next/server";
import { getFavorites } from "@/lib/api";

export async function GET(request: NextRequest) {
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

  try {
    const recipes = await getFavorites({ accessToken, apiKey });

    return NextResponse.json({ data: recipes });
  } catch {
    return NextResponse.json(
      { message: "Could not load favorites. Please try again." },
      { status: 502 },
    );
  }
}
