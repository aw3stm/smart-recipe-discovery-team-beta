import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchAccountFavorites,
  saveAccountFavorite,
  removeAccountFavorite,
} from "./account-favorites";
import { FavoritesApiError } from "./favorites-error";

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Account favorites client", () => {
  it("loads the logged-in user's favorite recipes", async () => {
    const recipes = [{ id: RECIPE_ID, title: "Pancakes" }];
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: recipes }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await fetchAccountFavorites();

    expect(mockFetch).toHaveBeenCalledWith("/api/favorites", {
      cache: "no-store",
    });
    expect(result).toEqual(recipes);
  });

  it("saves a favorite by recipe ID and returns its recipe", async () => {
    const recipe = { id: RECIPE_ID, title: "Pancakes" };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ data: recipe }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await expect(saveAccountFavorite(RECIPE_ID)).resolves.toEqual(recipe);

    expect(mockFetch).toHaveBeenCalledWith("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: RECIPE_ID }),
    });
  });

  it("returns no recipe when the recipe was already a favorite", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 204 }),
    );

    await expect(saveAccountFavorite(RECIPE_ID)).resolves.toBeNull();
  });

  it.each([
    ["no data array", { data: null }],
    ["a recipe without an ID", { data: [{ title: "Pancakes" }] }],
  ])("rejects a favorites list with %s", async (_case, body) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, status: 200, json: async () => body }),
    );

    await expect(fetchAccountFavorites()).rejects.toBeInstanceOf(
      FavoritesApiError,
    );
  });

  it("rejects a saved favorite without a recipe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({ data: null }),
      }),
    );

    await expect(saveAccountFavorite(RECIPE_ID)).rejects.toBeInstanceOf(
      FavoritesApiError,
    );
  });

  it("removes a favorite by recipe ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", mockFetch);

    await removeAccountFavorite(RECIPE_ID);

    expect(mockFetch).toHaveBeenCalledWith(`/api/favorites/${RECIPE_ID}`, {
      method: "DELETE",
    });
  });

  it("throws the route's message and status when a request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ message: "Not logged in." }),
      }),
    );

    const error = await saveAccountFavorite(RECIPE_ID).catch((e) => e);

    expect(error).toBeInstanceOf(FavoritesApiError);
    expect(error.message).toBe("Not logged in.");
    expect(error.status).toBe(401);
  });

  it("throws a fallback message when the failed response has no body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => {
          throw new SyntaxError("Unexpected end of JSON input");
        },
      }),
    );

    await expect(fetchAccountFavorites()).rejects.toThrow(
      "Could not load favorites. Please try again.",
    );
  });
});
