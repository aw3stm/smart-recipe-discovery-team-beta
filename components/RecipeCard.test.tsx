// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import RecipeCard from "./RecipeCard";
import type { Recipe } from "@/types/Recipe";

const mockRecipe: Recipe = {
  id: "1",
  title: "Spaghetti Pomodoro",
  description:
    "Classic Italian spaghetti with a rich tomato sauce and fresh basil.",
  prepTime: 10,
  cookTime: 20,
  servings: 2,
  difficulty: "Easy",
  category: "Dinner",
  ingredients: [],
  instructions: [],
  tags: ["Italian", "Vegetarian", "Pasta"],
  image: {
    url: "/images/recipe-placeholder.jpg",
    alt: "Spaghetti with tomato sauce topped with fresh basil leaves",
  },
  owner: {
    name: "FlavorCraft",
    email: "test@example.com",
    bio: null,
    avatar: {
      url: "/images/fallback.png",
      alt: "Placeholder avatar",
    },
    banner: {
      url: "/images/fallback.png",
      alt: "Placeholder banner",
    },
  },
  comments: [],
  _count: {
    favorites: 0,
  },
  created: "2026-11-26",
  updated: "2026-11-26",
};

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

describe("RecipeCard", () => {
  it("displays the recipe title", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(
      screen.getByRole("heading", { level: 2, name: mockRecipe.title }),
    ).toHaveClass("text-2xl", "leading-8", "font-semibold");
  });

  it("fills the available card height with a flex column and non-shrinking image", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });

    const article = screen.getByRole("article");
    expect(article).toHaveClass("h-full");
    expect(article.firstElementChild).toHaveClass("flex", "h-full", "flex-col");
    expect(screen.getByRole("img").parentElement).toHaveClass("shrink-0");
  });

  it("uses a padded text column that fills remaining card space", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });

    const textContainer = screen.getByRole("heading", {
      level: 2,
    }).parentElement;
    expect(textContainer).toHaveClass(
      "flex",
      "flex-1",
      "flex-col",
      "gap-4",
      "p-lg",
    );
    expect(textContainer).not.toHaveClass("m-3");
    expect(screen.getByText(mockRecipe.description).parentElement).toBe(
      textContainer,
    );
  });

  it("keeps wrapping metadata at the bottom inside the text column", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });

    const textContainer = screen.getByRole("heading", {
      level: 2,
    }).parentElement;
    const metadata = screen.getByText("30 min").parentElement;
    expect(metadata?.parentElement).toBe(textContainer);
    expect(textContainer?.lastElementChild).toBe(metadata);
    expect(metadata).toHaveClass(
      "mt-auto",
      "flex",
      "flex-wrap",
      "gap-2",
      "pt-xl",
    );
    for (const obsoleteClass of ["mb-2", "gap-1.5", "pt-3", "sm:gap-3"]) {
      expect(metadata).not.toHaveClass(obsoleteClass);
    }
    expect(screen.getByText("2 servings").parentElement).toBe(metadata);
    expect(screen.getByText(mockRecipe.difficulty).parentElement).toBe(
      metadata,
    );
  });

  it("displays the recipe description", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByText(mockRecipe.description)).toBeInTheDocument();
  });

  it("displays the recipe category", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByText(mockRecipe.category)).toBeInTheDocument();
  });

  it("displays the total recipe time", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByText("30 min")).toBeInTheDocument();
  });

  it("displays the number of servings", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByText("2 servings")).toBeInTheDocument();
  });

  it("displays the recipe difficulty", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByText(mockRecipe.difficulty)).toBeInTheDocument();
  });

  it("displays the recipe image with meaningful alt text", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByAltText(mockRecipe.image.alt)).toBeInTheDocument();
  });

  it("lazy-loads the recipe image by default", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });

    const image = screen.getByRole("img");

    expect(image).toHaveAttribute("loading", "lazy");
    expect(image).toHaveAttribute("fetchpriority", "auto");
  });

  it("eagerly loads the recipe image with high priority when prioritized", () => {
    render(<RecipeCard recipe={mockRecipe} prioritizeImage={true} />, {
      wrapper,
    });

    const image = screen.getByRole("img");

    expect(image).toHaveAttribute("loading", "eager");
    expect(image).toHaveAttribute("fetchpriority", "high");
  });

  it("links to the correct recipe details page", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    expect(screen.getByRole("link")).toHaveAttribute("href", "/recipes/1");
  });

  const recipeWithoutImage = {
    ...mockRecipe,
    image: {
      ...mockRecipe.image,
      url: "",
    },
  };

  it("displays a fallback image when the recipe image URL is missing", () => {
    render(<RecipeCard recipe={recipeWithoutImage} />, { wrapper });
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      expect.stringContaining(
        encodeURIComponent("/images/fallback-image.webp"),
      ),
    );
  });

  it("displays the fallback image when the recipe has no image", () => {
    const recipeWithNullImage = {
      ...mockRecipe,
      image: null,
    } as unknown as Recipe;

    render(<RecipeCard recipe={recipeWithNullImage} />, { wrapper });
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      expect.stringContaining(
        encodeURIComponent("/images/fallback-image.webp"),
      ),
    );
  });

  it("switches to the fallback image when the recipe image fails to load", () => {
    render(<RecipeCard recipe={mockRecipe} />, { wrapper });
    const image = screen.getByAltText(mockRecipe.image.alt);
    expect(image).toHaveAttribute(
      "src",
      expect.stringContaining(encodeURIComponent(mockRecipe.image.url)),
    );

    fireEvent.error(image);

    expect(screen.getByAltText(mockRecipe.image.alt)).toHaveAttribute(
      "src",
      expect.stringContaining(
        encodeURIComponent("/images/fallback-image.webp"),
      ),
    );
  });
});
