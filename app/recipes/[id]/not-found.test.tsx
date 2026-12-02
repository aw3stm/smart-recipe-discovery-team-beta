// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import RecipeNotFound from "./not-found";

describe("Recipe not-found page", () => {
  it("renders an accessible not-found heading", () => {
    render(<RecipeNotFound />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Recipe not found",
      }),
    ).toBeInTheDocument();
  });

  it("provides an explanation for the missing recipe", () => {
    render(<RecipeNotFound />);

    expect(
      screen.getByText(
        "The requested recipe does not exist or may have been removed.",
      ),
    ).toBeInTheDocument();
  });

  it("provides a recovery link to the recipe feed", () => {
    render(<RecipeNotFound />);

    expect(
      screen.getByRole("link", {
        name: "Back to recipes",
      }),
    ).toHaveAttribute("href", "/");
  });
});
