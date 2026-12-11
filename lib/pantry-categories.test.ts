import { describe, it, expect } from "vitest";
import { PANTRY_CATEGORIES, isPantryCategory } from "./pantry-categories";

describe("pantry categories", () => {
  it("defines the six approved categories in the correct order", () => {
    expect(PANTRY_CATEGORIES).toEqual([
      "Produce",
      "Dairy",
      "Protein",
      "Grain",
      "Condiment",
      "Other",
    ]);
  });

  it.each(PANTRY_CATEGORIES)("accepts the approved category %s", (category) => {
    expect(isPantryCategory(category)).toBe(true);
  });

  it.each([
    "Vegetables",
    "Spices",
    "dairy",
    "DAIRY",
    " Dairy ",
    "",
    " ",
    null,
    undefined,
    123,
    {},
    [],
  ])("rejects invalid category %j", (category) => {
    expect(isPantryCategory(category)).toBe(false);
  });
});
