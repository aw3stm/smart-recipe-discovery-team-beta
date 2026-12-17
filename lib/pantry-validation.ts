import { isPantryCategory } from "./pantry-categories";

export const MAX_PANTRY_NAME_LENGTH = 100;
export const MAX_PANTRY_UNIT_LENGTH = 50;

const writableFields = ["name", "quantity", "unit", "category"];

export function validatePantryItem(value: unknown): string | null {
  return validateFields(value, false);
}

export function validatePantryUpdate(value: unknown): string | null {
  return validateFields(value, true);
}

function validateFields(value: unknown, partial: boolean): string | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return "Invalid pantry item.";
  }

  const keys = Object.keys(value);

  if (
    (partial && keys.length === 0) ||
    keys.some((key) => !writableFields.includes(key))
  ) {
    return "Invalid pantry item.";
  }

  if (!partial || keys.includes("name")) {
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
  }

  if (
    (!partial || keys.includes("quantity")) &&
    (!("quantity" in value) ||
      typeof value.quantity !== "number" ||
      !Number.isFinite(value.quantity) ||
      value.quantity <= 0)
  ) {
    return "Quantity must be a positive number.";
  }

  if (!partial || keys.includes("unit")) {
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
  }

  if (
    (!partial || keys.includes("category")) &&
    (!("category" in value) || !isPantryCategory(value.category))
  ) {
    return "Please select a valid category.";
  }

  return null;
}
