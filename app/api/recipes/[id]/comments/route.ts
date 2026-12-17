import { NextRequest, NextResponse } from "next/server";
import {
  getRecipeComments,
  addRecipeComment,
  CommentApiError,
} from "@/lib/comments";
import { validateComment } from "@/lib/comment-validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function handleError(error: unknown) {
  if (error instanceof CommentApiError) {
    switch (error.status) {
      case 400:
        return json({ message: "Invalid comment request." }, 400);
      case 401:
        return json({ message: "Please log in again." }, 401);
      case 403:
        return json({ message: "Comment access denied." }, 403);
      case 404:
        return json({ message: "Recipe not found." }, 404);
      case 429:
        return json({ message: "Please try again later." }, 429);
    }
  }

  return json(
    {
      message: "Unable to load or submit comments. Please try again.",
    },
    502,
  );
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const comments = await getRecipeComments(id);

    return json({ data: comments });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const accessToken = request.cookies.get("accessToken")?.value.trim();

  if (!accessToken) {
    return json({ message: "Authentication required." }, 401);
  }

  const body: unknown = await request.json().catch(() => null);

  if (
    typeof body !== "object" ||
    body === null ||
    !("text" in body) ||
    typeof body.text !== "string"
  ) {
    return json({ message: "Comment cannot be empty." }, 400);
  }

  const validationError = validateComment(body.text);

  if (validationError) {
    return json({ message: validationError }, 400);
  }

  const apiKey = process.env.NOROFF_API_KEY?.trim();

  if (!apiKey) {
    return json({ message: "Missing API configuration." }, 500);
  }

  try {
    const { id } = await params;

    const comment = await addRecipeComment(id, body.text.trim(), {
      accessToken,
      apiKey,
    });

    return json({ data: comment }, 201);
  } catch (error) {
    return handleError(error);
  }
}
