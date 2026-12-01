// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { FavoritesProvider, useFavorites } from "./FavoritesContext";
import { writeFavorites, readFavorites } from "@/utils/favoritesStorage";

describe("FavoritesContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("initializes with persisted favorites", () => {
    writeFavorites(["recipe-1"]);

    const { result } = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    expect(result.current.isReady).toBe(true);
    expect(result.current.favorites).toEqual(["recipe-1"]);
    expect(result.current.isFavorite("recipe-1")).toBe(true);
    expect(result.current.isFavorite("recipe-2")).toBe(false);
  });

  it("adds and removes favorites", () => {
    const { result } = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    act(() => {
      result.current.toggleFavorite("recipe-1");
    });

    expect(result.current.isFavorite("recipe-1")).toBe(true);
    expect(readFavorites()).toEqual(["recipe-1"]);

    act(() => {
      result.current.toggleFavorite("recipe-1");
    });

    expect(result.current.isFavorite("recipe-1")).toBe(false);
    expect(readFavorites()).toEqual([]);
  });

  it("synchronizes favorite state between consumers", () => {
    const { result } = renderHook(
      () => ({
        first: useFavorites(),
        second: useFavorites(),
      }),
      {
        wrapper: FavoritesProvider,
      },
    );

    act(() => {
      result.current.first.toggleFavorite("recipe-1");
    });

    expect(result.current.first.isFavorite("recipe-1")).toBe(true);
    expect(result.current.second.isFavorite("recipe-1")).toBe(true);

    act(() => {
      result.current.second.toggleFavorite("recipe-1");
    });

    expect(result.current.first.isFavorite("recipe-1")).toBe(false);
    expect(result.current.second.isFavorite("recipe-1")).toBe(false);
  });

  it("restores favorites after the provider remounts", () => {
    const first = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    act(() => {
      first.result.current.toggleFavorite("recipe-1");
    });

    first.unmount();

    const second = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    expect(second.result.current.isFavorite("recipe-1")).toBe(true);
  });

  it("continues functioning when localStorage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    const { result } = renderHook(() => useFavorites(), {
      wrapper: FavoritesProvider,
    });

    act(() => {
      result.current.toggleFavorite("recipe-1");
    });

    expect(result.current.isFavorite("recipe-1")).toBe(true);

    act(() => {
      result.current.toggleFavorite("recipe-1");
    });

    expect(result.current.isFavorite("recipe-1")).toBe(false);
  });

  it("throws a descriptive error when used outside the provider", () => {
    expect(() => renderHook(() => useFavorites())).toThrow(
      "useFavorites must be used within a FavoritesProvider",
    );
  });
});
