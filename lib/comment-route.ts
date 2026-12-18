import { NextResponse } from "next/server";
import { CommentApiError } from "./comments";

interface CommentErrorMessages {
  notFound: string;
  fallback: string;
}

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function handleCommentError(
  error: unknown,
  messages: CommentErrorMessages,
) {
  if (error instanceof CommentApiError) {
    switch (error.status) {
      case 400:
        return json({ message: "Invalid comment request." }, 400);
      case 401:
        return json({ message: "Please log in again." }, 401);
      case 403:
        return json({ message: "Comment access denied." }, 403);
      case 404:
        return json({ message: messages.notFound }, 404);
      case 429:
        return json({ message: "Please try again later." }, 429);
    }
  }

  return json({ message: messages.fallback }, 502);
}
