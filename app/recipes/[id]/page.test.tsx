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
import { buildRecipeSchema } from "@/lib/recipe-schema";

vi.mock("@/lib/recipe-schema", { spy: true });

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
  ingredients: [
    { name: "Flour", quantity: 250, unit: "g" },
    { name: "Mozzarella", quantity: 125, unit: "g" },
  ],
  instructions: [
    "Prepare the dough.",
    "Add the toppings.",
    "Bake until golden.",
  ],
  tags: [],
  image: {
    url: "https://example.com/pizza.jpg",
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

  it("renders Recipe JSON-LD alongside the visible recipe content", async () => {
    const { container } = render(await RecipePage(createProps()));

    const scripts = container.querySelectorAll(
      'script[type="application/ld+json"]',
    );

    expect(scripts).toHaveLength(1);

    const schema = JSON.parse(scripts[0].textContent ?? "");

    expect(schema).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: mockRecipe.title,
      image: [mockRecipe.image.url],
      prepTime: "PT15M",
      cookTime: "PT20M",
      recipeYield: "4",
      recipeIngredient: ["250 g Flour", "125 g Mozzarella"],
      recipeInstructions: [
        {
          "@type": "HowToStep",
          text: "Prepare the dough.",
        },
        {
          "@type": "HowToStep",
          text: "Add the toppings.",
        },
        {
          "@type": "HowToStep",
          text: "Bake until golden.",
        },
      ],
    });

    expect(
      screen.getByRole("heading", { name: mockRecipe.title }),
    ).toBeInTheDocument();

    expect(getSingularRecipe).toHaveBeenCalledExactlyOnceWith(VALID_RECIPE_ID);
  });

  it("preserves the recipe page when structured data cannot be generated", async () => {
    vi.mocked(getSingularRecipe).mockResolvedValueOnce({
      ...mockRecipe,
      image: { url: "", alt: "" },
    });

    const { container } = render(await RecipePage(createProps()));

    expect(
      container.querySelector('script[type="application/ld+json"]'),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: mockRecipe.title }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: "Ingredients" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: "Instructions" }),
    ).toBeInTheDocument();
  });

  it("safely escapes potentially malicious content in JSON-LD", async () => {
    const maliciousText =
      '</script><script id="injected-script">alert(1)</script>';

    vi.mocked(getSingularRecipe).mockResolvedValueOnce({
      ...mockRecipe,
      instructions: [maliciousText],
    });

    const { container } = render(await RecipePage(createProps()));

    const script = container.querySelector(
      'script[type="application/ld+json"]',
    );

    expect(script).not.toBeNull();

    const serialised = script?.textContent ?? "";

    expect(serialised).not.toContain("<");
    expect(serialised).toContain("\\u003c");

    expect(JSON.parse(serialised)).toMatchObject({
      recipeInstructions: [
        {
          "@type": "HowToStep",
          text: maliciousText,
        },
      ],
    });

    expect(container.querySelector("#injected-script")).not.toBeInTheDocument();
  });

  it.each(["generation", "serialization"])(
    "renders visible recipe content without JSON-LD after unexpected %s errors",
    async (operation) => {
      if (operation === "generation") {
        vi.mocked(buildRecipeSchema).mockImplementationOnce(() => {
          throw new Error("Unexpected schema failure");
        });
      } else {
        const schema = buildRecipeSchema(mockRecipe)!;
        vi.mocked(buildRecipeSchema).mockReturnValueOnce(
          Object.assign(schema, {
            toJSON() {
              throw new Error("Unexpected serialization failure");
            },
          }),
        );
      }

      const { container } = render(await RecipePage(createProps()));

      expect(
        container.querySelector('script[type="application/ld+json"]'),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: mockRecipe.title }),
      ).toBeInTheDocument();
      expect(screen.getByText("Flour")).toBeInTheDocument();
      expect(screen.getByText("Prepare the dough.")).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Ingredients" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Instructions" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Comments" }),
      ).toBeInTheDocument();
      expect(notFound).not.toHaveBeenCalled();
    },
  );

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
