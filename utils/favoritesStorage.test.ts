// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFavorites, writeFavorites } from "./favoritesStorage";

const STORAGE_KEY = "flavorcraft:favorites";

describe("Favorites storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("returns an empty array when no favorites are stored", () => {
    expect(readFavorites()).toEqual([]);
  });

  it("reads stored recipe IDs", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(["recipe-1", "recipe-2"]));

    expect(readFavorites()).toEqual(["recipe-1", "recipe-2"]);
  });

  it("removes duplicate recipe IDs when reading", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(["recipe-1", "recipe-1", "recipe-2"]),
    );

    expect(readFavorites()).toEqual(["recipe-1", "recipe-2"]);
  });

  it("handles malformed JSON without crashing", () => {
    localStorage.setItem(STORAGE_KEY, "invalid-json");

    expect(readFavorites()).toEqual([]);
  });

  it.each([null, 123, "recipe-1", { id: "recipe-1" }, ["recipe-1", 123]])(
    "rejects invalid stored data: %j",
    (value) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));

      expect(readFavorites()).toEqual([]);
    },
  );

  it("writes recipe IDs to localStorage", () => {
    expect(writeFavorites(["recipe-1", "recipe-2"])).toBe(true);

    expect(localStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify(["recipe-1", "recipe-2"]),
    );
  });

  it("persists an empty array when all favorites are removed", () => {
    writeFavorites(["recipe-1"]);

    expect(writeFavorites([])).toBe(true);
    expect(readFavorites()).toEqual([]);
  });

  it("handles unavailable storage when reading", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    expect(readFavorites()).toEqual([]);
  });

  it("handles unavailable storage when writing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    expect(writeFavorites(["recipe-1"])).toBe(false);
  });

  it("handles storage quota errors", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage quota exceeded", "QuotaExceededError");
    });

    expect(writeFavorites(["recipe-1"])).toBe(false);
  });
});
