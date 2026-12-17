import { describe, expect, it } from "vitest";
import { validatePantryItem, validatePantryUpdate } from "./pantry-validation";

const validItem = {
  name: "Tomatoes",
  quantity: 2,
  unit: "whole",
  category: "Produce",
};

describe("Pantry partial update validation", () => {
  it.each([
    { name: " Tomatoes " },
    { quantity: 0.5 },
    { unit: " kg " },
    { category: "Produce" },
    { name: "Tomatoes", quantity: 2 },
    { name: ` ${"a".repeat(100)} `, unit: ` ${"a".repeat(50)} ` },
    validItem,
  ])("accepts valid supplied fields %j", (value) => {
    expect(validatePantryUpdate(value)).toBeNull();
  });

  it.each([
    {},
    null,
    undefined,
    [],
    "invalid",
    { owner: "someone" },
    { quantity: 2, extra: true },
  ])("rejects empty, malformed or unknown-field updates %j", (value) => {
    expect(validatePantryUpdate(value)).toBe("Invalid pantry item.");
  });

  it.each([
    { name: " " },
    { name: null },
    { name: undefined },
    { name: "a".repeat(101) },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: NaN },
    { quantity: Infinity },
    { quantity: "2" },
    { quantity: null },
    { quantity: undefined },
    { unit: " " },
    { unit: null },
    { unit: undefined },
    { unit: "a".repeat(51) },
    { category: "Invalid" },
    { category: null },
    { category: undefined },
    { name: "Tomatoes", quantity: 0 },
  ])("applies the existing field rules to partial updates %j", (value) => {
    expect(validatePantryUpdate(value)).toBe(
      validatePantryItem({ ...validItem, ...value }),
    );
    expect(validatePantryUpdate(value)).not.toBeNull();
  });

  it.each(["name", "quantity", "unit", "category"])(
    "still requires %s for creation",
    (field) => {
      const value = Object.fromEntries(
        Object.entries(validItem).filter(([key]) => key !== field),
      );
      expect(validatePantryItem(value)).not.toBeNull();
    },
  );
});

describe("Pantry item validation", () => {
  it("accepts a valid pantry item", () => {
    expect(validatePantryItem(validItem)).toBeNull();
  });

  it.each(["", " ", "\n\t"])("rejects empty ingredient name %j", (name) => {
    expect(validatePantryItem({ ...validItem, name })).toBe(
      "Ingredient name is required.",
    );
  });

  it.each(["a".repeat(100), `  ${"a".repeat(100)}  `])(
    "accepts ingredient names at the trimmed limit",
    (name) => {
      expect(validatePantryItem({ ...validItem, name })).toBeNull();
    },
  );

  it.each(["a".repeat(101), `  ${"a".repeat(101)}  `])(
    "rejects ingredient names exceeding the limit",
    (name) => {
      expect(validatePantryItem({ ...validItem, name })).toBe(
        "Ingredient name cannot exceed 100 characters.",
      );
    },
  );

  it.each(["a".repeat(50), `  ${"a".repeat(50)}  `])(
    "accepts units at the trimmed limit",
    (unit) => {
      expect(validatePantryItem({ ...validItem, unit })).toBeNull();
    },
  );

  it.each(["a".repeat(51), `  ${"a".repeat(51)}  `])(
    "rejects units exceeding the limit",
    (unit) => {
      expect(validatePantryItem({ ...validItem, unit })).toBe(
        "Unit cannot exceed 50 characters.",
      );
    },
  );

  it.each([0, -1, NaN, Infinity, -Infinity, "2", null])(
    "rejects invalid quantity %j",
    (quantity) => {
      expect(validatePantryItem({ ...validItem, quantity })).toBe(
        "Quantity must be a positive number.",
      );
    },
  );

  it.each([0.25, 0.5, 1, 100])("accepts positive quantity %j", (quantity) => {
    expect(validatePantryItem({ ...validItem, quantity })).toBeNull();
  });

  it.each(["", " ", null])("rejects invalid unit %j", (unit) => {
    expect(validatePantryItem({ ...validItem, unit })).toBe(
      "Unit is required.",
    );
  });

  it.each(["", "produce", "Invalid", null])(
    "rejects invalid category %j",
    (category) => {
      expect(validatePantryItem({ ...validItem, category })).toBe(
        "Please select a valid category.",
      );
    },
  );

  it.each([null, undefined, [], "invalid"])(
    "rejects malformed payload %j",
    (payload) => {
      expect(validatePantryItem(payload)).toBe("Invalid pantry item.");
    },
  );

  it("rejects unexpected writable fields", () => {
    expect(
      validatePantryItem({
        ...validItem,
        owner: "another-user",
      }),
    ).toBe("Invalid pantry item.");
  });

  it("accepts surrounding whitespace", () => {
    expect(
      validatePantryItem({
        ...validItem,
        name: "  Tomatoes  ",
        unit: "  whole  ",
      }),
    ).toBeNull();
  });
});
