// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import FavoriteButton from "./FavoriteButton";

describe("FavoriteButton", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders an outlined heart when the recipe is not saved", () => {
    render(<FavoriteButton recipeId="recipe-1" />);

    const button = screen.getByRole("button", {
      name: "Add to favorites",
    });

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");
  });

  it("saves a recipe when the button is clicked", () => {
    render(<FavoriteButton recipeId="recipe-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Add to favorites" }));

    const button = screen.getByRole("button", {
      name: "Remove from favorites",
    });

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    expect(getFavorites()).toContain("recipe-1");
  });

  it("removes a saved recipe when clicked again", () => {
    saveFavorites(["recipe-1"]);

    render(<FavoriteButton recipeId="recipe-1" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Remove from favorites" }),
    );

    expect(
      screen.getByRole("button", { name: "Add to favorites" }),
    ).toHaveAttribute("aria-pressed", "false");

    expect(getFavorites()).not.toContain("recipe-1");
  });

  it("restores the saved state after remounting", () => {
    const { unmount } = render(<FavoriteButton recipeId="recipe-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Add to favorites" }));

    unmount();

    render(<FavoriteButton recipeId="recipe-1" />);

    expect(
      screen.getByRole("button", { name: "Remove from favorites" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("preserves other saved recipes", () => {
    saveFavorites(["recipe-2"]);

    render(<FavoriteButton recipeId="recipe-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Add to favorites" }));

    expect(getFavorites()).toEqual(["recipe-2", "recipe-1"]);
  });

  it("synchronizes buttons representing the same recipe", () => {
    render(
      <>
        <FavoriteButton recipeId="recipe-1" />
        <FavoriteButton recipeId="recipe-1" />
      </>,
    );

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add to favorites" })[0],
    );

    expect(
      screen.getAllByRole("button", { name: "Remove from favorites" }),
    ).toHaveLength(2);
  });

  it("does not crash when localStorage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoriteButton recipeId="recipe-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Add to favorites" }));

    expect(
      screen.getByRole("button", { name: "Remove from favorites" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
