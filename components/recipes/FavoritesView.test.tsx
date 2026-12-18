// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import type { Recipe } from "@/types/Recipe";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import FavoritesView from "./FavoritesView";

const mockRecipe: Recipe = {
  id: "recipe-1",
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
    alt: "Margherita pizza",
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

const recipes: Recipe[] = [
  mockRecipe,
  {
    ...mockRecipe,
    id: "recipe-2",
    title: "Tomato Soup",
  },
  {
    ...mockRecipe,
    id: "recipe-3",
    title: "Chocolate Chip Cookies",
  },
];

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

function logIn() {
  localStorage.setItem(
    "flavorcraft-user",
    JSON.stringify({
      name: "TestUser",
      email: "test@stud.noroff.no",
      avatar: { url: "", alt: "" },
      banner: { url: "", alt: "" },
    }),
  );
}

function accountFavorites(ids: string[], extra: Recipe[] = []) {
  const known = [...recipes, ...extra];

  return new Response(
    JSON.stringify({
      data: ids.map(
        (id) =>
          known.find((recipe) => recipe.id === id) ?? { ...mockRecipe, id },
      ),
    }),
    { status: 200 },
  );
}

describe("FavoritesView", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("displays account favorites when logged in", async () => {
    logIn();
    saveFavorites(["recipe-1"]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(null, { status: 204 })
          : accountFavorites(["recipe-2"]),
      ),
    );

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(
      await screen.findByRole("link", { name: "Tomato Soup" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("displays account favorites that are not in the recipe list", async () => {
    logIn();
    const fishTacos = { ...mockRecipe, id: "recipe-9", title: "Fish Tacos" };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(accountFavorites(["recipe-9"], [fishTacos])),
    );

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(
      await screen.findByRole("link", { name: "Fish Tacos" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("removes an account favorite from the page when it is unfavorited", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(null, { status: 204 })
          : accountFavorites(["recipe-1", "recipe-2"]),
      ),
    );

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(
      await screen.findByRole("button", { name: "Favorite Margherita Pizza" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("link", { name: "Margherita Pizza" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: "Tomato Soup" }),
    ).toBeInTheDocument();
  });

  it("keeps the error on the page when removing a favorite fails", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(null, { status: 502 })
          : accountFavorites(["recipe-1"]),
      ),
    );

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(
      await screen.findByRole("button", { name: "Favorite Margherita Pizza" }),
    );

    expect(
      await screen.findByText("Could not update favorites. Please try again."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Margherita Pizza" }),
    ).toBeInTheDocument();
  });

  it("asks to log in again when the session has expired", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    );

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(
      await screen.findByText("Your session has expired. Please log in again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in again" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("displays a loading state while account favorites load", () => {
    logIn();
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(screen.getByText("Loading favorites...")).toBeInTheDocument();
  });

  it("loads account favorites again after retrying a failed load", async () => {
    logIn();
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValue(accountFavorites(["recipe-1"]));
    vi.stubGlobal("fetch", mockFetch);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: "Margherita Pizza" }),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("displays an empty state with a link to browse recipes", () => {
    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(screen.getByText("No favorites yet")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Browse recipes" }),
    ).toHaveAttribute("href", "/");

    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("displays only saved recipes", () => {
    saveFavorites(["recipe-1", "recipe-2"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(screen.getAllByRole("article")).toHaveLength(2);

    expect(
      screen.getByRole("link", { name: "Margherita Pizza" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Tomato Soup" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("link", { name: "Chocolate Chip Cookies" }),
    ).not.toBeInTheDocument();
  });

  it("immediately removes a recipe when it is unfavorited", () => {
    saveFavorites(["recipe-1", "recipe-2"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(
      screen.getByRole("button", { name: "Favorite Margherita Pizza" }),
    );

    expect(
      screen.queryByRole("link", { name: "Margherita Pizza" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Tomato Soup" }),
    ).toBeInTheDocument();

    expect(getFavorites()).toEqual(["recipe-2"]);
  });

  it("displays the empty state after removing the last favorite", () => {
    saveFavorites(["recipe-1"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(
      screen.getByRole("button", { name: "Favorite Margherita Pizza" }),
    );

    expect(screen.getByText("No favorites yet")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(getFavorites()).toEqual([]);

    expect(
      screen.getByRole("link", { name: "Browse recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("restores saved recipes after remounting", () => {
    saveFavorites(["recipe-1"]);

    const { unmount } = render(<FavoritesView recipes={recipes} />, {
      wrapper,
    });

    unmount();

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(
      screen.getByRole("link", { name: "Margherita Pizza" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Favorite Margherita Pizza" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("synchronizes when favorites change in another tab", () => {
    saveFavorites(["recipe-1"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    saveFavorites(["recipe-2"]);

    fireEvent(window, new Event("storage"));

    expect(
      screen.queryByRole("link", { name: "Margherita Pizza" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Tomato Soup" }),
    ).toBeInTheDocument();
  });

  it("handles unavailable localStorage without crashing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load favorites. Please try again.",
    );

    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();

    expect(screen.queryByText("No favorites yet")).not.toBeInTheDocument();
  });

  it("recovers after retrying an unavailable storage operation", () => {
    saveFavorites(["recipe-1"]);

    const getItemSpy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(screen.getByRole("alert")).toBeInTheDocument();

    getItemSpy.mockRestore();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Margherita Pizza" }),
    ).toBeInTheDocument();
  });

  it("handles unavailable recipes without deleting saved IDs", () => {
    saveFavorites(["missing-recipe"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    expect(
      screen.getByText("Your saved recipes are currently unavailable."),
    ).toBeInTheDocument();

    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(getFavorites()).toEqual(["missing-recipe"]);
  });

  it("preserves saved recipes when removal fails", async () => {
    saveFavorites(["recipe-1"]);

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoritesView recipes={recipes} />, { wrapper });

    fireEvent.click(
      screen.getByRole("button", { name: "Favorite Margherita Pizza" }),
    );

    expect(
      screen.getByRole("link", { name: "Margherita Pizza" }),
    ).toBeInTheDocument();

    expect(getFavorites()).toEqual(["recipe-1"]);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
  });

  it("prioritizes the first saved recipe image and lazy loads the remaining images", async () => {
    saveFavorites(["recipe-1", "recipe-2", "recipe-3"]);

    render(<FavoritesView recipes={recipes} />, { wrapper });

    const images = await screen.findAllByRole("img");

    expect(images).toHaveLength(3);

    expect(images[0]).toHaveAttribute("loading", "eager");
    expect(images[0]).toHaveAttribute("fetchpriority", "high");

    images.slice(1).forEach((image) => {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("fetchpriority", "auto");
    });
  });
});
