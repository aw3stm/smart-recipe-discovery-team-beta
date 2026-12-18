// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Recipe } from "@/types/Recipe";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { getFavorites } from "@/lib/favorites";
import RecipeDetail from "./RecipeDetail";

vi.mock("@/components/recipes/RecipeComments", () => ({
  default: ({ recipeId }: { recipeId: string }) => (
    <section aria-label="Comments" data-recipe-id={recipeId}>
      <h2>Comments</h2>
    </section>
  ),
}));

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

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

describe("RecipeDetail", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the recipe title and image", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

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

  it("eagerly loads the main recipe image with high priority", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    const image = screen.getByRole("img", {
      name: mockRecipe.image.alt,
    });

    expect(image).toHaveAttribute("loading", "eager");
    expect(image).toHaveAttribute("fetchpriority", "high");
  });

  it("renders preparation time, cooking time and servings", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    expect(screen.getByText("Prep time")).toBeInTheDocument();
    expect(screen.getByText("20 min")).toBeInTheDocument();

    expect(screen.getByText("Cook time")).toBeInTheDocument();
    expect(screen.getByText("15 min")).toBeInTheDocument();

    expect(screen.getByText("Servings")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("renders the recipe category with shared card badge styling", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    const badge = screen.getByText(mockRecipe.category);

    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass(
      "py-2",
      "rounded-r-full",
      "bg-primary",
      "text-foreground",
    );
    expect(badge).not.toHaveClass("p-1");
    expect(badge.parentElement).toHaveClass(
      "absolute",
      "top-4",
      "left-0",
      "z-1",
    );
  });

  it("renders all recipe tags", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    const tags = screen.getByRole("list", {
      name: "Recipe tags",
    });

    expect(within(tags).getAllByRole("listitem")).toHaveLength(3);

    mockRecipe.tags.forEach((tag) => {
      expect(within(tags).getByText(tag)).toBeInTheDocument();
    });
  });

  it("does not render an empty tags list", () => {
    render(<RecipeDetail recipe={{ ...mockRecipe, tags: [] }} />, { wrapper });

    expect(
      screen.queryByRole("list", { name: "Recipe tags" }),
    ).not.toBeInTheDocument();
  });

  it("renders ingredients with quantities and units", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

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
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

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
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("renders an accessible favourite button", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    expect(
      screen.getByRole("button", {
        name: `Favorite ${mockRecipe.title}`,
      }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("saves and removes a favourite from the detail page", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    const button = screen.getByRole("button", {
      name: `Favorite ${mockRecipe.title}`,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(getFavorites()).toContain(mockRecipe.id);

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(getFavorites()).toEqual([]);
  });

  it("restores the favourite state after remounting", () => {
    const { unmount } = render(<RecipeDetail recipe={mockRecipe} />, {
      wrapper,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: `Favorite ${mockRecipe.title}`,
      }),
    );

    unmount();

    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    expect(
      screen.getByRole("button", {
        name: `Favorite ${mockRecipe.title}`,
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("renders comments below the recipe with the correct recipe ID", () => {
    render(<RecipeDetail recipe={mockRecipe} />, { wrapper });

    const article = screen.getByRole("article");
    const comments = screen.getByRole("region", {
      name: "Comments",
    });

    expect(comments).toBeInTheDocument();
    expect(comments).toHaveAttribute("data-recipe-id", mockRecipe.id);

    expect(article.nextElementSibling).toBe(comments);

    expect(
      within(article).getByRole("region", { name: "Ingredients" }),
    ).toBeInTheDocument();

    expect(
      within(article).getByRole("region", { name: "Instructions" }),
    ).toBeInTheDocument();
  });
});
