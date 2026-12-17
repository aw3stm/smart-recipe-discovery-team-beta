import "server-only";

import type {
  PantryItem,
  PantryItemResponse,
  PantryItemsResponse,
} from "@/types/Pantry";
import { PantryApiError } from "./pantry-error";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableMedia(value: unknown): boolean {
  return (
    value === null ||
    (isObject(value) &&
      typeof value.url === "string" &&
      typeof value.alt === "string")
  );
}

function isPantryOwner(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    (value.bio === null || typeof value.bio === "string") &&
    isNullableMedia(value.avatar) &&
    isNullableMedia(value.banner)
  );
}

function isPantryItem(value: unknown): value is PantryItem {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    !!value.id.trim() &&
    typeof value.name === "string" &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    typeof value.unit === "string" &&
    typeof value.category === "string" &&
    typeof value.created === "string" &&
    typeof value.updated === "string" &&
    isPantryOwner(value.owner)
  );
}

function isIntegerAtLeast(value: unknown, minimum: number): boolean {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value >= minimum
  );
}

function hasPaginationMeta(meta: Record<string, unknown>): boolean {
  return (
    typeof meta.isFirstPage === "boolean" &&
    typeof meta.isLastPage === "boolean" &&
    isIntegerAtLeast(meta.currentPage, 1) &&
    isIntegerAtLeast(meta.pageCount, 0) &&
    isIntegerAtLeast(meta.totalCount, 0) &&
    (meta.previousPage === null || isIntegerAtLeast(meta.previousPage, 1)) &&
    (meta.nextPage === null || isIntegerAtLeast(meta.nextPage, 1))
  );
}

export async function readJson(
  response: Response,
  layout: "list",
): Promise<PantryItemsResponse>;
export async function readJson(
  response: Response,
  layout: "item",
): Promise<PantryItemResponse>;
export async function readJson(
  response: Response,
  layout: "list" | "item",
): Promise<PantryItemsResponse | PantryItemResponse> {
  try {
    const result: unknown = await response.json();
    if (!isObject(result) || !isObject(result.meta)) throw new Error();
    if (layout === "list") {
      if (
        !Array.isArray(result.data) ||
        !result.data.every(isPantryItem) ||
        !hasPaginationMeta(result.meta)
      )
        throw new Error();
    } else if (!isPantryItem(result.data)) {
      throw new Error();
    }
    // Validate required response fields while tolerating additive API properties.
    return result as unknown as PantryItemsResponse | PantryItemResponse;
  } catch {
    throw new PantryApiError(
      "Invalid pantry API response.",
      "response",
      response.status,
    );
  }
}
