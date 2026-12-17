import type { RecipeComment } from "@/types/RecipeComment";
import { validateComment } from "./comment-validation";

const BASE_API = "https://v2.api.noroff.dev/recipe-book/recipes";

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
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

function parseComment(value: unknown, recipeId: string): RecipeComment {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !value.id.trim() ||
    value.recipeId !== recipeId ||
    typeof value.text !== "string" ||
    !isValidDate(value.created) ||
    !isValidDate(value.updated) ||
    !isRecord(value.author) ||
    typeof value.author.name !== "string"
  ) {
    throw invalidResponse();
  }

  const author: RecipeComment["author"] = {
    name: value.author.name,
  };

  const avatar = value.author.avatar;

  if (avatar === null) {
    author.avatar = null;
  } else if (avatar !== undefined) {
    if (
      !isRecord(avatar) ||
      typeof avatar.url !== "string" ||
      (avatar.alt !== undefined && typeof avatar.alt !== "string")
    ) {
      throw invalidResponse();
    }

    author.avatar = {
      url: avatar.url,
      ...(typeof avatar.alt === "string" ? { alt: avatar.alt } : {}),
    };
  }

  return {
    id: value.id,
    recipeId,
    text: value.text,
    created: value.created,
    updated: value.updated,
    author,
  };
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

  if (!isRecord(result) || !("data" in result)) {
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

  if (!credentials.accessToken.trim()) {
    throw new CommentApiError("Authentication required.", 401);
  }

  if (!credentials.apiKey.trim()) {
    throw new CommentApiError("Missing API configuration.", 500);
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${credentials.accessToken}`,
      "X-Noroff-API-Key": credentials.apiKey,
    },
    body: JSON.stringify({ text: trimmedText }),
    cache: "no-store",
  });

  const data = await readResponse(response);

  return parseComment(data, recipeId);
}
