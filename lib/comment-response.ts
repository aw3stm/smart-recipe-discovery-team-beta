import type { RecipeComment } from "@/types/RecipeComment";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isCommentResponse(value: unknown): value is { data: unknown } {
  return isRecord(value) && "data" in value;
}

export function parseRecipeComment(
  value: unknown,
  recipeId: string,
): RecipeComment | null {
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
    return null;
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
      return null;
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
