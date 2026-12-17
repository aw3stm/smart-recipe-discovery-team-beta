// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { getAllRecipes } from "@/lib/api";
import FavoritesPage from "./page";

vi.mock("@/lib/api", () => ({
  getAllRecipes: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

describe("Favorites page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    vi.mocked(getAllRecipes).mockResolvedValue([]);
  });

  it("renders the favourites page heading", async () => {
    render(await FavoritesPage(), { wrapper });

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "My favourite recipes",
      }),
    ).toBeInTheDocument();
  });

  it("provides a navigation link back to the recipe feed", async () => {
    render(await FavoritesPage(), { wrapper });

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("fetches recipes using the API service", async () => {
    render(await FavoritesPage(), { wrapper });

    expect(getAllRecipes).toHaveBeenCalledTimes(1);
  });

  it("renders the empty state with a link to browse recipes", async () => {
    render(await FavoritesPage(), { wrapper });

    expect(screen.getByText("No favorites yet")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Browse recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("propagates API failures instead of displaying a misleading empty state", async () => {
    vi.mocked(getAllRecipes).mockRejectedValue(
      new Error("Failed to fetch recipes: 500"),
    );

    await expect(FavoritesPage()).rejects.toThrow(
      "Failed to fetch recipes: 500",
    );
  });
});
