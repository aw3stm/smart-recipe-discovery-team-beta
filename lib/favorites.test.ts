// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getFavorites, saveFavorites } from "./favorites";

describe("favorites storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an empty list when no favorites are saved", () => {
    expect(getFavorites()).toEqual([]);
  });

  it("persists and retrieves favorite recipe IDs", () => {
    expect(saveFavorites(["recipe-1", "recipe-2"])).toBe(true);
    expect(getFavorites()).toEqual(["recipe-1", "recipe-2"]);
  });

  it("removes saved favorites", () => {
    saveFavorites(["recipe-1"]);
    expect(saveFavorites([])).toBe(true);
    expect(getFavorites()).toEqual([]);
  });

  it("handles malformed JSON", () => {
    localStorage.setItem("flavorcraft-favorites", "invalid JSON");
    expect(getFavorites()).toEqual([]);
  });

  it("handles invalid stored data structures", () => {
    localStorage.setItem(
      "flavorcraft-favorites",
      JSON.stringify({ id: "recipe-1" }),
    );

    expect(getFavorites()).toEqual([]);
  });

  it("ignores invalid recipe ID values", () => {
    localStorage.setItem(
      "flavorcraft-favorites",
      JSON.stringify(["recipe-1", 123, null]),
    );

    expect(getFavorites()).toEqual(["recipe-1"]);
  });

  it("handles unavailable storage when reading", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(getFavorites()).toEqual([]);
  });

  it("handles unavailable storage when writing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(saveFavorites(["recipe-1"])).toBe(false);
  });
});
