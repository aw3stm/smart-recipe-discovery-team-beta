import { NextRequest } from "next/server";
import { updateRecipeComment, deleteRecipeComment } from "@/lib/comments";
import { json, handleCommentError } from "@/lib/comment-route";
import { validateComment } from "@/lib/comment-validation";

type RouteContext = {
  params: Promise<{ id: string; commentId: string }>;
};

const errorMessages = {
  notFound: "Comment not found.",
  fallback: "Unable to save your comment. Please try again.",
};

function getCredentials(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value.trim();

  if (!accessToken) {
    return { error: json({ message: "Authentication required." }, 401) };
  }

  const apiKey = process.env.NOROFF_API_KEY?.trim();

  if (!apiKey) {
    return { error: json({ message: "Missing API configuration." }, 500) };
  }

  return { credentials: { accessToken, apiKey } };
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { credentials, error } = getCredentials(request);

  if (error) {
    return error;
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

  try {
    const { id, commentId } = await params;

    const comment = await updateRecipeComment(
      id,
      commentId,
      body.text.trim(),
      credentials,
    );

    if (comment.id !== commentId) {
      return json({ message: errorMessages.fallback }, 502);
    }

    return json({ data: comment });
  } catch (error) {
    return handleCommentError(error, errorMessages);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { credentials, error } = getCredentials(request);

  if (error) {
    return error;
  }

  try {
    const { commentId } = await params;

    await deleteRecipeComment(commentId, credentials);

    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleCommentError(error, errorMessages);
  }
}
