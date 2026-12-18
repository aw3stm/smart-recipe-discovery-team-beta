// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Recipe } from "@/types/Recipe";
import RecipeExplorer from "./RecipeExplorer";

function createRecipe(title: string, category: string, tags: string[]) {
  return {
    id: title,
    title,
    description: "",
    prepTime: 10,
    cookTime: 10,
    servings: 2,
    difficulty: "Easy",
    category,
    tags,
    image: { url: "/images/fallback-image.webp", alt: title },
    _count: { favorites: 0 },
  } as Recipe;
}

const recipes = [
  createRecipe("Greek Salad", "Lunch", ["Vegetarian"]),
  createRecipe("Margherita Pizza", "Dinner", ["vegetarian"]),
  createRecipe("Pepperoni Pizza", "Dinner", ["Meat"]),
];

function selectFilter(name: string, value: string) {
  fireEvent.change(screen.getByRole("combobox", { name }), {
    target: { value },
  });
}

function search(value: string) {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
  act(() => {
    vi.advanceTimersByTime(300);
  });
}

function getTitles() {
  return screen.queryAllByRole("heading").map((heading) => heading.textContent);
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

describe("RecipeExplorer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<RecipeExplorer recipes={recipes} />, { wrapper });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("generates the filter options from the recipes", () => {
    const options = screen
      .getAllByRole("option")
      .map((option) => option.textContent);

    expect(options).toEqual([
      "All categories",
      "Dinner",
      "Lunch",
      "All tags",
      "Meat",
      "Vegetarian",
    ]);
  });

  it("shows only vegetarian recipes when Vegetarian is selected", () => {
    selectFilter("Tag", "Vegetarian");

    expect(getTitles()).toEqual(["Greek Salad", "Margherita Pizza"]);
  });

  it("combines the category and tag filters", () => {
    selectFilter("Category", "Dinner");
    selectFilter("Tag", "Vegetarian");

    expect(getTitles()).toEqual(["Margherita Pizza"]);
  });

  it("keeps the search active when the filters are cleared", () => {
    selectFilter("Tag", "Vegetarian");
    search("PIZZA");

    expect(getTitles()).toEqual(["Margherita Pizza"]);

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(screen.getByRole("searchbox")).toHaveValue("PIZZA");
    expect(getTitles()).toEqual(["Margherita Pizza", "Pepperoni Pizza"]);
  });

  it("keeps the filters active when the search is cleared", () => {
    selectFilter("Tag", "Vegetarian");
    search("pizza");

    search("");

    expect(getTitles()).toEqual(["Greek Salad", "Margherita Pizza"]);
  });

  it("shows a message when no recipes match", () => {
    search("sushi");

    expect(screen.getByRole("status")).toHaveTextContent(
      "No recipes match your search or filters.",
    );
  });

  it("prioritizes the first recipe image", () => {
    const images = screen.getAllByRole("img");

    expect(images[0]).toHaveAttribute("loading", "eager");
    expect(images[0]).toHaveAttribute("fetchpriority", "high");
  });

  it("lazy-loads all remaining recipe images", () => {
    const images = screen.getAllByRole("img");

    expect(images).toHaveLength(recipes.length);

    images.slice(1).forEach((image) => {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("fetchpriority", "auto");
    });
  });
});
