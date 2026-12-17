// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { notFound } from "next/navigation";
import { getSingularRecipe, RecipeNotFoundError } from "@/lib/api";
import type { Recipe } from "@/types/Recipe";
import RecipePage from "./page";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getSingularRecipe: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
}));

vi.mock("@/components/recipes/RecipeComments", () => ({
  default: ({ recipeId }: { recipeId: string }) => (
    <section aria-label="Comments" data-recipe-id={recipeId}>
      <h2>Comments</h2>
    </section>
  ),
}));

const VALID_RECIPE_ID = "00000000-0000-4000-8000-000000000001";

const NOT_FOUND_ERROR = new Error("Not found");

const mockRecipe: Recipe = {
  id: VALID_RECIPE_ID,
  title: "Margherita Pizza",
  description: "A classic Italian pizza.",
  prepTime: 15,
  cookTime: 20,
  servings: 4,
  difficulty: "Easy",
  category: "Dinner",
  ingredients: [],
  instructions: [],
  tags: [],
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

function createProps(id: string = VALID_RECIPE_ID) {
  return {
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve({}),
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

describe("Recipe detail page", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(getSingularRecipe).mockResolvedValue(mockRecipe);

    vi.mocked(notFound).mockImplementation(() => {
      throw NOT_FOUND_ERROR;
    });
  });

  it("renders the requested recipe detail", async () => {
    render(await RecipePage(createProps()), { wrapper });

    expect(
      screen.getByRole("region", { name: "Ingredients" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: "Instructions" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("region", { name: "Comments" })).toHaveAttribute(
      "data-recipe-id",
      VALID_RECIPE_ID,
    );

    expect(notFound).not.toHaveBeenCalled();
  });

  it("passes the route ID to the API service", async () => {
    await RecipePage(createProps());

    expect(getSingularRecipe).toHaveBeenCalledExactlyOnceWith(VALID_RECIPE_ID);
  });

  it.each(["invalid-id", VALID_RECIPE_ID])(
    "invokes notFound when recipe ID %s cannot be resolved",
    async (id) => {
      vi.mocked(getSingularRecipe).mockRejectedValue(
        new RecipeNotFoundError(id),
      );

      await expect(RecipePage(createProps(id))).rejects.toBe(NOT_FOUND_ERROR);

      expect(notFound).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    new Error("API request failed: 500"),
    new TypeError("Failed to fetch"),
  ])("propagates unexpected errors: %s", async (error) => {
    vi.mocked(getSingularRecipe).mockRejectedValue(error);

    await expect(RecipePage(createProps())).rejects.toBe(error);

    expect(notFound).not.toHaveBeenCalled();
  });
});
