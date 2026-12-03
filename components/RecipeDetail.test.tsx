// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { Recipe } from "@/types/Recipe";
import RecipeDetail from "./RecipeDetail";

const mockRecipe: Recipe = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Margherita Pizza",
  description: "A classic Italian pizza.",
  prepTime: 20,
  cookTime: 15,
  servings: 4,
  difficulty: "Easy",
  category: "Dinner",
  ingredients: [
    { name: "Pizza dough", quantity: 1, unit: "ball" },
    { name: "Mozzarella", quantity: 200, unit: "g" },
  ],
  instructions: [
    "Preheat the oven.",
    "Spread the tomato sauce over the dough.",
    "Add mozzarella and bake.",
  ],
  tags: ["Italian", "Vegetarian", "Quick"],
  image: {
    url: "/images/fallback-image.webp",
    alt: "Margherita Pizza",
  },
  owner: {
    name: "test-user",
    email: "test@example.com",
    bio: null,
    avatar: { url: "", alt: "" },
    banner: { url: "", alt: "" },
  },
  comments: [],
  _count: {
    favorites: 0,
  },
  created: "2026-11-01T00:00:00Z",
  updated: "2026-11-01T00:00:00Z",
};

describe("RecipeDetail", () => {
  it("renders the recipe title and image", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: mockRecipe.title,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("img", {
        name: mockRecipe.image.alt,
      }),
    ).toBeInTheDocument();
  });

  it("renders preparation time, cooking time and servings", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    expect(screen.getByText("Prep time")).toBeInTheDocument();
    expect(screen.getByText("20 min")).toBeInTheDocument();

    expect(screen.getByText("Cook time")).toBeInTheDocument();
    expect(screen.getByText("15 min")).toBeInTheDocument();

    expect(screen.getByText("Servings")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("renders the recipe category", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    expect(screen.getByText(mockRecipe.category)).toBeInTheDocument();
  });

  it("renders all recipe tags", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    const tags = screen.getByRole("list", {
      name: "Recipe tags",
    });

    expect(within(tags).getAllByRole("listitem")).toHaveLength(3);

    mockRecipe.tags.forEach((tag) => {
      expect(within(tags).getByText(tag)).toBeInTheDocument();
    });
  });

  it("does not render an empty tags list", () => {
    render(<RecipeDetail recipe={{ ...mockRecipe, tags: [] }} />);

    expect(
      screen.queryByRole("list", { name: "Recipe tags" }),
    ).not.toBeInTheDocument();
  });

  it("renders ingredients with quantities and units", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    const ingredients = screen.getByRole("region", {
      name: "Ingredients",
    });

    const list = within(ingredients).getByRole("list");
    const items = within(list).getAllByRole("listitem");

    expect(list.tagName).toBe("UL");
    expect(items).toHaveLength(2);

    expect(items[0]).toHaveTextContent(/^Pizza dough\s*1 ball$/);
    expect(items[1]).toHaveTextContent(/^Mozzarella\s*200 g$/);
  });

  it("renders instructions as an ordered list in the correct sequence", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    const instructions = screen.getByRole("region", {
      name: "Instructions",
    });

    const list = within(instructions).getByRole("list");
    const items = within(list).getAllByRole("listitem");

    expect(list.tagName).toBe("OL");
    expect(items).toHaveLength(mockRecipe.instructions.length);

    mockRecipe.instructions.forEach((instruction, index) => {
      expect(items[index]).toHaveTextContent(instruction);
    });
  });

  it("provides a navigation link back to the recipe feed", () => {
    render(<RecipeDetail recipe={mockRecipe} />);

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });
});
