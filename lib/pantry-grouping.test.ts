import { describe, it, expect } from "vitest";
import { groupPantryItems } from "./pantry-grouping";
import { PANTRY_CATEGORIES } from "./pantry-categories";

describe("groupPantryItems", () => {
  it("returns no groups for an empty pantry", () => {
    expect(groupPantryItems([])).toEqual([]);
  });

  it("groups items by their category", () => {
    const milk = { id: "1", name: "Milk", category: "Dairy" };
    const cheese = { id: "2", name: "Cheese", category: "Dairy" };
    const carrot = { id: "3", name: "Carrot", category: "Produce" };

    expect(groupPantryItems([milk, cheese, carrot])).toEqual([
      { category: "Produce", items: [carrot] },
      { category: "Dairy", items: [milk, cheese] },
    ]);
  });

  it("returns groups in the approved category order", () => {
    const items = [...PANTRY_CATEGORIES]
      .reverse()
      .map((category) => ({ category }));

    expect(groupPantryItems(items).map((group) => group.category)).toEqual(
      PANTRY_CATEGORIES,
    );
  });

  it("omits empty categories", () => {
    const item = { category: "Protein" };

    expect(groupPantryItems([item])).toEqual([
      { category: "Protein", items: [item] },
    ]);
  });

  it("groups unsupported categories under Other", () => {
    const spice = { name: "Paprika", category: "Spices" };
    const milk = { name: "Milk", category: "dairy" };
    const other = { name: "Tea", category: "Other" };

    expect(groupPantryItems([spice, milk, other])).toEqual([
      { category: "Other", items: [spice, milk, other] },
    ]);
  });

  it("preserves item order within each category", () => {
    const items = [
      { name: "Yoghurt", category: "Dairy" },
      { name: "Milk", category: "Dairy" },
      { name: "Cheese", category: "Dairy" },
    ];

    expect(groupPantryItems(items)).toEqual([{ category: "Dairy", items }]);
  });

  it("does not mutate the original array or item data", () => {
    const item = Object.freeze({
      name: "Paprika",
      category: "Spices",
    });

    const items = Object.freeze([item]);

    expect(groupPantryItems(items)).toEqual([
      { category: "Other", items: [item] },
    ]);

    expect(items).toEqual([{ name: "Paprika", category: "Spices" }]);
  });
});
