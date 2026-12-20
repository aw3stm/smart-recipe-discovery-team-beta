import type { RecipeComment } from "@/types/RecipeComment";
import { validateComment } from "./comment-validation";
import { isCommentResponse, parseRecipeComment } from "./comment-response";

const BASE_API = "https://v2.api.noroff.dev/recipe-book/recipes";
const COMMENTS_API = "https://v2.api.noroff.dev/recipe-book/comments";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CommentCredentials {
  accessToken: string;
  apiKey: string;
}

export class CommentApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CommentApiError";
  }
}

function invalidResponse(): CommentApiError {
  return new CommentApiError("Invalid comments API response.", 502);
}

function getCommentsUrl(recipeId: string): string {
  if (!UUID_PATTERN.test(recipeId)) {
    throw new CommentApiError("Invalid recipe ID.", 400);
  }

  return `${BASE_API}/${recipeId}/comments`;
}

function getCommentUrl(commentId: string): string {
  if (!UUID_PATTERN.test(commentId)) {
    throw new CommentApiError("Invalid comment ID.", 400);
  }

  return `${COMMENTS_API}/${commentId}`;
}

function authHeaders(credentials: CommentCredentials): Record<string, string> {
  if (!credentials.accessToken.trim()) {
    throw new CommentApiError("Authentication required.", 401);
  }

  if (!credentials.apiKey.trim()) {
    throw new CommentApiError("Missing API configuration.", 500);
  }

  return {
    Authorization: `Bearer ${credentials.accessToken}`,
    "X-Noroff-API-Key": credentials.apiKey,
  };
}

function parseComment(value: unknown, recipeId: string): RecipeComment {
  const comment = parseRecipeComment(value, recipeId);
  if (!comment) throw invalidResponse();
  return comment;
}

async function readResponse(response: Response): Promise<unknown> {
  if (!response.ok) {
    throw new CommentApiError(
      `Comments API request failed: ${response.status}`,
      response.status,
    );
  }

  const result: unknown = await response.json().catch(() => {
    throw invalidResponse();
  });

  if (!isCommentResponse(result)) {
    throw invalidResponse();
  }

  return result.data;
}

export async function getRecipeComments(
  recipeId: string,
): Promise<RecipeComment[]> {
  const response = await fetch(getCommentsUrl(recipeId), {
    cache: "no-store",
  });

  const data = await readResponse(response);

  if (!Array.isArray(data)) {
    throw invalidResponse();
  }

  return data
    .map((comment) => parseComment(comment, recipeId))
    .sort((a, b) => Date.parse(b.created) - Date.parse(a.created));
}

export async function addRecipeComment(
  recipeId: string,
  text: string,
  credentials: CommentCredentials,
): Promise<RecipeComment> {
  const url = getCommentsUrl(recipeId);
  const trimmedText = text.trim();
  const validationError = validateComment(trimmedText);

  if (validationError) {
    throw new CommentApiError(validationError, 400);
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(credentials),
    },
    body: JSON.stringify({ text: trimmedText }),
    cache: "no-store",
  });

  const data = await readResponse(response);

  return parseComment(data, recipeId);
}

export async function updateRecipeComment(
  recipeId: string,
  commentId: string,
  text: string,
  credentials: CommentCredentials,
): Promise<RecipeComment> {
  if (!UUID_PATTERN.test(recipeId)) {
    throw new CommentApiError("Invalid recipe ID.", 400);
  }

  const url = getCommentUrl(commentId);
  const trimmedText = text.trim();
  const validationError = validateComment(trimmedText);

  if (validationError) {
    throw new CommentApiError(validationError, 400);
  }

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(credentials),
    },
    body: JSON.stringify({ text: trimmedText }),
    cache: "no-store",
  });

  const data = await readResponse(response);

  return parseComment(data, recipeId);
}

export async function deleteRecipeComment(
  commentId: string,
  credentials: CommentCredentials,
): Promise<void> {
  const response = await fetch(getCommentUrl(commentId), {
    method: "DELETE",
    headers: authHeaders(credentials),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new CommentApiError(
      `Comments API request failed: ${response.status}`,
      response.status,
    );
  }
}
