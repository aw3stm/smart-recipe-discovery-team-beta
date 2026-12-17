import { isPantryCategory } from "./pantry-categories";

export const MAX_PANTRY_NAME_LENGTH = 100;
export const MAX_PANTRY_UNIT_LENGTH = 50;

const writableFields = ["name", "quantity", "unit", "category"];

export function validatePantryItem(value: unknown): string | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return "Invalid pantry item.";
  }

  if (Object.keys(value).some((key) => !writableFields.includes(key))) {
    return "Invalid pantry item.";
  }

  if (
    !("name" in value) ||
    typeof value.name !== "string" ||
    !value.name.trim()
  ) {
    return "Ingredient name is required.";
  }

  if (value.name.trim().length > MAX_PANTRY_NAME_LENGTH) {
    return `Ingredient name cannot exceed ${MAX_PANTRY_NAME_LENGTH} characters.`;
  }

  if (
    !("quantity" in value) ||
    typeof value.quantity !== "number" ||
    !Number.isFinite(value.quantity) ||
    value.quantity <= 0
  ) {
    return "Quantity must be a positive number.";
  }

  if (
    !("unit" in value) ||
    typeof value.unit !== "string" ||
    !value.unit.trim()
  ) {
    return "Unit is required.";
  }

  if (value.unit.trim().length > MAX_PANTRY_UNIT_LENGTH) {
    return `Unit cannot exceed ${MAX_PANTRY_UNIT_LENGTH} characters.`;
  }

  if (!("category" in value) || !isPantryCategory(value.category)) {
    return "Please select a valid category.";
  }

  return null;
}
