// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { FavoritesProvider, useFavorites } from "./FavoritesContext";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import type { AuthUser } from "@/types/AuthUser";

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";
const OTHER_ID = "00000000-0000-4000-8000-000000000002";
const USER: AuthUser = {
  name: "TestUser",
  email: "test@stud.noroff.no",
  avatar: { url: "", alt: "" },
  banner: { url: "", alt: "" },
};

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

function logIn() {
  localStorage.setItem("flavorcraft-user", JSON.stringify(USER));
}

function stubFavoritesRoute(saved: string[], writeStatus = 204) {
  const mockFetch = vi.fn(async (_url: string, init?: RequestInit) => {
    if (!init?.method) {
      return new Response(
        JSON.stringify({ data: saved.map((id) => ({ id, title: id })) }),
        { status: 200 },
      );
    }

    return new Response(null, { status: writeStatus });
  });
  vi.stubGlobal("fetch", mockFetch);

  return mockFetch;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useFavorites", () => {
  it("reads favorites from localStorage when logged out", () => {
    saveFavorites([RECIPE_ID]);

    const { result } = renderHook(() => useFavorites(), { wrapper });

    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    expect(result.current.isLoading).toBe(false);
  });

  it("saves to localStorage and not the API when logged out", async () => {
    const mockFetch = stubFavoritesRoute([]);
    const { result } = renderHook(() => useFavorites(), { wrapper });

    let saved = false;
    await act(async () => {
      saved = await result.current.toggleFavorite(RECIPE_ID);
    });

    expect(saved).toBe(true);
    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    expect(getFavorites()).toEqual([RECIPE_ID]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("shows an error when localStorage cannot be read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    const { result } = renderHook(() => useFavorites(), { wrapper });

    expect(result.current.error).toBe(
      "Could not load favorites. Please try again.",
    );
  });

  it("loads favorites from the account when logged in", async () => {
    logIn();
    saveFavorites([OTHER_ID]);
    stubFavoritesRoute([RECIPE_ID]);

    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => {
      expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("shows no localStorage favorites while account favorites load", () => {
    logIn();
    saveFavorites([OTHER_ID]);
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    const { result } = renderHook(() => useFavorites(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.favoriteIds).toEqual([]);
  });

  it("does not change favorites before account favorites have loaded", async () => {
    logIn();
    const mockFetch = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal("fetch", mockFetch);
    const { result } = renderHook(() => useFavorites(), { wrapper });

    let saved = true;
    await act(async () => {
      saved = await result.current.toggleFavorite(RECIPE_ID);
    });

    expect(saved).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("moves localStorage favorites to the account on login", async () => {
    saveFavorites([OTHER_ID]);
    const mockFetch = stubFavoritesRoute([RECIPE_ID]);
    const { result } = renderHook(
      () => ({ favorites: useFavorites(), auth: useAuth() }),
      { wrapper },
    );

    act(() => {
      result.current.auth.login(USER);
    });

    await waitFor(() => {
      expect(result.current.favorites.isLoading).toBe(false);
    });
    expect(mockFetch).toHaveBeenCalledWith("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: OTHER_ID }),
    });
    expect(getFavorites()).toEqual([]);
  });

  it("keeps localStorage favorites that could not be moved", async () => {
    logIn();
    saveFavorites([OTHER_ID]);
    stubFavoritesRoute([RECIPE_ID], 502);
    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => {
      expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    });
    expect(getFavorites()).toEqual([OTHER_ID]);
  });

  it("drops localStorage favorites whose recipe no longer exists", async () => {
    logIn();
    saveFavorites([OTHER_ID]);
    stubFavoritesRoute([RECIPE_ID], 404);
    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => {
      expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    });
    expect(getFavorites()).toEqual([]);
  });

  it("moves localStorage favorites one at a time", async () => {
    logIn();
    saveFavorites([RECIPE_ID, OTHER_ID]);
    let inFlight = 0;
    let mostInFlight = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (!init?.method) {
          return new Response(JSON.stringify({ data: [] }), { status: 200 });
        }

        mostInFlight = Math.max(mostInFlight, ++inFlight);
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight--;

        return new Response(null, { status: 204 });
      }),
    );
    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mostInFlight).toBe(1);
    expect(getFavorites()).toEqual([]);
  });

  it("goes back to localStorage favorites after logout", async () => {
    logIn();
    stubFavoritesRoute([RECIPE_ID]);
    const { result } = renderHook(
      () => ({ favorites: useFavorites(), auth: useAuth() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.favorites.favoriteIds).toEqual([RECIPE_ID]);
    });
    saveFavorites([OTHER_ID]);

    await act(async () => {
      await result.current.auth.logout();
    });

    expect(result.current.favorites.favoriteIds).toEqual([OTHER_ID]);
  });

  it("saves to the account when logged in", async () => {
    logIn();
    const mockFetch = stubFavoritesRoute([]);
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.toggleFavorite(RECIPE_ID);
    });

    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    expect(mockFetch).toHaveBeenCalledWith("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: RECIPE_ID }),
    });
    expect(getFavorites()).toEqual([]);
  });

  it("ignores a second toggle while the first request is in flight", async () => {
    logIn();
    let finishSave: (response: Response) => void = () => {};
    const mockFetch = vi.fn((_url: string, init?: RequestInit) =>
      init?.method
        ? new Promise<Response>((resolve) => {
            finishSave = resolve;
          })
        : Promise.resolve(
            new Response(JSON.stringify({ data: [] }), { status: 200 }),
          ),
    );
    vi.stubGlobal("fetch", mockFetch);
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let first: Promise<boolean> = Promise.resolve(false);
    act(() => {
      first = result.current.toggleFavorite(RECIPE_ID);
      void result.current.toggleFavorite(RECIPE_ID);
    });

    expect(result.current.pendingIds).toEqual([RECIPE_ID]);
    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);

    await act(async () => {
      finishSave(new Response(null, { status: 204 }));
      await first;
    });

    expect(
      mockFetch.mock.calls.filter(([, init]) => init?.method),
    ).toHaveLength(1);
    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    expect(result.current.pendingIds).toEqual([]);
  });

  it("lists the account's favorite recipes from the API", async () => {
    logIn();
    stubFavoritesRoute([RECIPE_ID]);
    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => {
      expect(result.current.favoriteRecipes).toEqual([
        { id: RECIPE_ID, title: RECIPE_ID },
      ]);
    });
  });

  it("has no account recipes when logged out", () => {
    saveFavorites([RECIPE_ID]);

    const { result } = renderHook(() => useFavorites(), { wrapper });

    expect(result.current.favoriteRecipes).toBeNull();
  });

  it("adds the recipe the API returns when saving", async () => {
    logIn();
    const recipe = { id: OTHER_ID, title: "Fish Tacos" };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(JSON.stringify({ data: recipe }), { status: 201 })
          : new Response(JSON.stringify({ data: [] }), { status: 200 }),
      ),
    );
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.toggleFavorite(OTHER_ID);
    });

    expect(result.current.favoriteRecipes).toEqual([recipe]);
  });

  it("removes from the account when an account favorite is toggled", async () => {
    logIn();
    const mockFetch = stubFavoritesRoute([RECIPE_ID]);
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => {
      expect(result.current.favoriteIds).toEqual([RECIPE_ID]);
    });

    await act(async () => {
      await result.current.toggleFavorite(RECIPE_ID);
    });

    expect(result.current.favoriteIds).toEqual([]);
    expect(mockFetch).toHaveBeenCalledWith(`/api/favorites/${RECIPE_ID}`, {
      method: "DELETE",
    });
  });

  it("updates the heart before the request finishes", async () => {
    logIn();
    stubFavoritesRoute([]);
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let finishSave: (response: Response) => void = () => {};
    vi.mocked(fetch).mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = resolve;
      }),
    );

    let pending: Promise<boolean> = Promise.resolve(false);
    act(() => {
      pending = result.current.toggleFavorite(RECIPE_ID);
    });

    expect(result.current.favoriteIds).toEqual([RECIPE_ID]);

    await act(async () => {
      finishSave(new Response(null, { status: 204 }));
      await pending;
    });
  });

  it("reverts the heart when the account request fails", async () => {
    logIn();
    stubFavoritesRoute([], 500);
    const { result } = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let saved = true;
    await act(async () => {
      saved = await result.current.toggleFavorite(RECIPE_ID);
    });

    expect(saved).toBe(false);
    expect(result.current.favoriteIds).toEqual([]);
  });

  it("shows an error when account favorites cannot be loaded", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => {
      expect(result.current.error).toBe(
        "Could not load favorites. Please try again.",
      );
    });
    expect(result.current.isLoading).toBe(false);
  });
});
