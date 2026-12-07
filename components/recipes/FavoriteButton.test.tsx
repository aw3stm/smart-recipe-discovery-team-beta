// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import FavoriteButton from "./FavoriteButton";

const recipeProps = {
  recipeId: "recipe-1",
  recipeTitle: "Chocolate Chip Cookies",
};

const accessibleName = "Favorite Chocolate Chip Cookies";

describe("FavoriteButton", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders an outlined heart when the recipe is not saved", () => {
    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");
  });

  it("saves a recipe and preserves its accessible name when toggled", () => {
    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAccessibleName(accessibleName);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    expect(getFavorites()).toContain("recipe-1");
  });

  it("removes a saved recipe when clicked again", () => {
    saveFavorites(["recipe-1"]);

    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAccessibleName(accessibleName);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");
    expect(getFavorites()).toEqual([]);
  });

  it("restores the saved state after remounting", () => {
    const { unmount } = render(<FavoriteButton {...recipeProps} />);

    fireEvent.click(screen.getByRole("button", { name: accessibleName }));

    unmount();

    render(<FavoriteButton {...recipeProps} />);

    expect(
      screen.getByRole("button", { name: accessibleName }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("preserves other saved recipes", () => {
    saveFavorites(["recipe-2"]);

    render(<FavoriteButton {...recipeProps} />);

    fireEvent.click(screen.getByRole("button", { name: accessibleName }));

    expect(getFavorites()).toEqual(["recipe-2", "recipe-1"]);
  });

  it("synchronizes buttons representing the same recipe", () => {
    render(
      <>
        <FavoriteButton {...recipeProps} />
        <FavoriteButton {...recipeProps} />
      </>,
    );

    const buttons = screen.getAllByRole("button", {
      name: accessibleName,
    });

    expect(buttons).toHaveLength(2);

    fireEvent.click(buttons[0]);

    buttons.forEach((button) => {
      expect(button).toHaveAttribute("aria-pressed", "true");
    });
  });

  it("preserves the previous state and displays an error when localStorage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
  });

  it("preserves a saved favorite when removal fails", () => {
    saveFavorites(["recipe-1"]);

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    expect(getFavorites()).toEqual(["recipe-1"]);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
  });

  it("clears the error after successfully retrying a failed save", () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementationOnce(() => {
        throw new Error("Storage unavailable");
      });

    render(<FavoriteButton {...recipeProps} />);

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("alert")).toBeInTheDocument();

    setItemSpy.mockRestore();

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(getFavorites()).toContain("recipe-1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("provides distinct accessible names for different recipes", () => {
    render(
      <>
        <FavoriteButton {...recipeProps} />
        <FavoriteButton recipeId="recipe-2" recipeTitle="French Knights" />
      </>,
    );

    expect(
      screen.getByRole("button", { name: accessibleName }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Favorite French Knights" }),
    ).toBeInTheDocument();
  });

  it("does not overwrite existing favorites when reading storage fails", () => {
    saveFavorites(["recipe-2"]);

    render(<FavoriteButton {...recipeProps} />);

    const getItemSpy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(setItemSpy).not.toHaveBeenCalled();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );

    getItemSpy.mockRestore();

    expect(getFavorites()).toEqual(["recipe-2"]);
  });
});
