import { describe, it, expect, vi, afterEach } from "vitest";
// Next.js resolves this build-time boundary; unit tests run outside Next.js.
vi.mock("server-only", () => ({}));
import { getFavorites, addFavorite, removeFavorite } from "./favorites-api";

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";
const RECIPE_ID = "00000000-0000-4000-8000-000000000001";
const auth = { accessToken: "token-123", apiKey: "key-456" };

const authHeaders = {
  Authorization: "Bearer token-123",
  "X-Noroff-API-Key": "key-456",
};

function page(recipeIds: string[], isLastPage: boolean, currentPage = 1) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      data: recipeIds.map((id) => ({
        id: `fav-${id}`,
        recipeId: id,
        recipe: { id, title: `Recipe ${id}` },
      })),
      meta: { isLastPage, currentPage },
    }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Favorites API service", () => {
  it("lists the user's favorite recipes with auth headers", async () => {
    const mockFetch = vi.fn().mockResolvedValue(page([RECIPE_ID], true));
    vi.stubGlobal("fetch", mockFetch);

    const result = await getFavorites(auth);

    expect(mockFetch).toHaveBeenCalledWith(
      `${FAVORITES_API}?page=1&limit=100`,
      {
        cache: "no-store",
        headers: authHeaders,
      },
    );
    expect(result).toEqual([{ id: RECIPE_ID, title: `Recipe ${RECIPE_ID}` }]);
  });

  it("follows pagination until the last page", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(page(["a"], false))
      .mockResolvedValueOnce(page(["b"], true, 2));
    vi.stubGlobal("fetch", mockFetch);

    const result = await getFavorites(auth);

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch).toHaveBeenLastCalledWith(
      `${FAVORITES_API}?page=2&limit=100`,
      {
        cache: "no-store",
        headers: authHeaders,
      },
    );
    expect(result.map((recipe) => recipe.id)).toEqual(["a", "b"]);
  });

  it("stops paging when a page has no favorites", async () => {
    const mockFetch = vi.fn().mockResolvedValue(page([], false));
    vi.stubGlobal("fetch", mockFetch);

    const result = await getFavorites(auth);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result).toEqual([]);
  });

  it("stops after 100 pages when the API never reaches the last page", async () => {
    let currentPage = 0;
    const mockFetch = vi.fn(async () => page(["a"], false, ++currentPage));
    vi.stubGlobal("fetch", mockFetch);

    await expect(getFavorites(auth)).rejects.toMatchObject({ status: 502 });
    expect(mockFetch).toHaveBeenCalledTimes(100);
  });

  it.each([
    [
      "no data array",
      { data: null, meta: { isLastPage: true, currentPage: 1 } },
    ],
    [
      "a favorite without a recipe",
      { data: [{ recipeId: "a" }], meta: { isLastPage: true, currentPage: 1 } },
    ],
    [
      "a recipe without a title",
      {
        data: [{ recipe: { id: "a" } }],
        meta: { isLastPage: true, currentPage: 1 },
      },
    ],
    ["no paging meta", { data: [] }],
    [
      "the wrong page",
      { data: [], meta: { isLastPage: true, currentPage: 2 } },
    ],
  ])("rejects a favorites list with %s", async (_case, body) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, status: 200, json: async () => body }),
    );

    await expect(getFavorites(auth)).rejects.toMatchObject({ status: 502 });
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

    await expect(addFavorite(RECIPE_ID, auth)).rejects.toMatchObject({
      status: 502,
    });
  });

  it("rejects a malformed recipe ID without calling the API", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    await expect(removeFavorite("../recipes", auth)).rejects.toMatchObject({
      name: "FavoritesApiError",
      status: 400,
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("throws when listing favorites fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 401 }),
    );

    await expect(getFavorites(auth)).rejects.toMatchObject({
      name: "FavoritesApiError",
      status: 401,
    });
  });

  it("adds a favorite by recipe ID and returns its recipe", async () => {
    const recipe = { id: RECIPE_ID, title: "Pancakes" };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        data: { id: "fav-1", recipeId: RECIPE_ID, recipe },
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await expect(addFavorite(RECIPE_ID, auth)).resolves.toEqual(recipe);

    expect(mockFetch).toHaveBeenCalledWith(FAVORITES_API, {
      cache: "no-store",
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: RECIPE_ID }),
    });
  });

  it("treats an already favorited recipe (409) as success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 409 }),
    );

    await expect(addFavorite(RECIPE_ID, auth)).resolves.toBeNull();
  });

  it("throws when adding a favorite fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    await expect(addFavorite(RECIPE_ID, auth)).rejects.toThrow(
      `Failed to add favorite ${RECIPE_ID}: 404`,
    );
  });

  it("removes a favorite by recipe ID, not favorite ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", mockFetch);

    await removeFavorite(RECIPE_ID, auth);

    expect(mockFetch).toHaveBeenCalledWith(`${FAVORITES_API}/${RECIPE_ID}`, {
      cache: "no-store",
      method: "DELETE",
      headers: authHeaders,
    });
  });

  it("treats a recipe that is not a favorite (404) as removed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    await expect(removeFavorite(RECIPE_ID, auth)).resolves.toBeUndefined();
  });

  it("throws when removing a favorite fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    await expect(removeFavorite(RECIPE_ID, auth)).rejects.toThrow(
      `Failed to remove favorite ${RECIPE_ID}: 503`,
    );
  });
});
