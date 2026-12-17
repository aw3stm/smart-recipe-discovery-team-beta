import "server-only";

import { NextResponse } from "next/server";
import { PantryAccessError } from "./pantry-auth";
import { PantryApiError } from "./pantry-error";
import { validatePantryItem, validatePantryUpdate } from "./pantry-validation";
import type {
  CreatePantryItemData,
  PantryItem,
  UpdatePantryItemData,
} from "@/types/Pantry";
import type { PantryListItem } from "@/types/PantryListItem";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export function invalidResponse(): never {
  throw new PantryApiError("Invalid pantry API response.", "response");
}

export function toListItem(item: PantryItem): PantryListItem {
  if (
    typeof item.name !== "string" ||
    typeof item.quantity !== "number" ||
    !Number.isFinite(item.quantity) ||
    typeof item.unit !== "string" ||
    typeof item.category !== "string"
  ) {
    invalidResponse();
  }

  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    category: item.category,
  };
}

export async function readPantryPayload(
  request: Request,
): Promise<CreatePantryItemData> {
  const body: unknown = await request.json().catch(() => null);

  const error = validatePantryItem(body);

  if (error) {
    throw new PantryApiError(error, "validation", 400);
  }

  // The shared validator has checked all four writable fields.
  const data = body as CreatePantryItemData;

  return {
    name: data.name.trim(),
    quantity: data.quantity,
    unit: data.unit.trim(),
    category: data.category,
  };
}

export async function readPantryUpdatePayload(
  request: Request,
): Promise<UpdatePantryItemData> {
  const body: unknown = await request.json().catch(() => null);
  const error = validatePantryUpdate(body);

  if (error) {
    throw new PantryApiError(error, "validation", 400);
  }

  // Validation guarantees at least one writable field and checks every supplied value.
  const data = body as UpdatePantryItemData;

  return {
    ...data,
    ...(data.name !== undefined ? { name: data.name.trim() } : {}),
    ...(data.unit !== undefined ? { unit: data.unit.trim() } : {}),
  };
}

export function handlePantryError(error: unknown, fallbackMessage: string) {
  if (error instanceof PantryAccessError) {
    return json({ message: error.message }, error.status);
  }

  if (error instanceof PantryApiError) {
    if (error.kind === "validation") {
      return json(
        {
          message:
            error.status === 400 ? error.message : "Invalid pantry request.",
        },
        400,
      );
    }

    if (error.kind === "http") {
      switch (error.status) {
        case 400:
          return json({ message: "Invalid pantry item." }, 400);

        case 401:
          return json({ message: "Please log in to access your pantry." }, 401);

        case 403:
          return json({ message: "Unable to access your pantry." }, 403);

        case 404:
          return json({ message: "Pantry item not found." }, 404);

        case 429:
          return json(
            {
              message: "Too many requests. Please try again later.",
            },
            429,
          );
      }
    }

    return json({ message: fallbackMessage }, 502);
  }

  return json({ message: "An unexpected pantry error occurred." }, 500);
}
