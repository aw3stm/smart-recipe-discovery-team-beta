import { NextRequest } from "next/server";
import { getRecipeComments, addRecipeComment } from "@/lib/comments";
import { json, handleCommentError } from "@/lib/comment-route";
import { validateComment } from "@/lib/comment-validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const errorMessages = {
  notFound: "Recipe not found.",
  fallback: "Unable to load or submit comments. Please try again.",
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const comments = await getRecipeComments(id);

    return json({ data: comments });
  } catch (error) {
    return handleCommentError(error, errorMessages);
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
    return handleCommentError(error, errorMessages);
  }
}
