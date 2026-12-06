import { describe, expect, it } from "vitest";
import type { Recipe } from "@/types/Recipe";
import { filterRecipes, getFilterOptions } from "./filterRecipes";

const recipes = [
  {
    title: "Greek Salad",
    description: "Fresh salad with feta.",
    category: "Lunch",
    tags: ["Vegetarian", "Quick"],
  },
  {
    title: "Margherita Pizza",
    description: "A classic Italian pizza.",
    category: "Dinner",
    tags: ["vegetarian "],
  },
  {
    title: "Pepperoni Pizza",
    description: "Pizza with spicy sausage.",
    category: "dinner",
    tags: ["Meat"],
  },
] as Recipe[];

const noFilters = { query: "", category: "", tag: "" };

function getTitles(filters: Partial<typeof noFilters>) {
  return filterRecipes(recipes, { ...noFilters, ...filters }).map(
    (recipe) => recipe.title,
  );
}

describe("getFilterOptions", () => {
  it("sorts options and removes duplicates and empty values", () => {
    expect(
      getFilterOptions(["quick", "Dinner", "Quick ", "", "dinner"]),
    ).toEqual(["Dinner", "Quick"]);
  });
});

describe("filterRecipes", () => {
  it("returns all recipes when no filters are selected", () => {
    expect(getTitles({})).toHaveLength(3);
  });

  it("searches the title", () => {
    expect(getTitles({ query: "pepperoni" })).toEqual(["Pepperoni Pizza"]);
  });

  it("searches the description", () => {
    expect(getTitles({ query: "feta" })).toEqual(["Greek Salad"]);
  });

  it("filters by tag", () => {
    expect(getTitles({ tag: "Vegetarian" })).toEqual([
      "Greek Salad",
      "Margherita Pizza",
    ]);
  });

  it("filters by category regardless of casing", () => {
    expect(getTitles({ category: "Dinner" })).toEqual([
      "Margherita Pizza",
      "Pepperoni Pizza",
    ]);
  });

  it("combines search, category and tag", () => {
    expect(
      getTitles({ query: "pizza", category: "Dinner", tag: "Vegetarian" }),
    ).toEqual(["Margherita Pizza"]);
  });
});
