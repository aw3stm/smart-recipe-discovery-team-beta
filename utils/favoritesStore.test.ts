// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFavoritesStore } from "./favoritesStore";
import { readFavorites, writeFavorites } from "./favoritesStorage";

describe("Favorites store", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("provides an empty server snapshot for hydration", () => {
    writeFavorites(["recipe-1"]);

    const store = createFavoritesStore();

    expect(store.getServerSnapshot()).toEqual({
      favorites: [],
      isReady: false,
    });
  });

  it("initializes from persisted favorites", () => {
    writeFavorites(["recipe-1", "recipe-2"]);

    const store = createFavoritesStore();

    expect(store.getSnapshot()).toEqual({
      favorites: ["recipe-1", "recipe-2"],
      isReady: true,
    });
  });

  it("returns a stable snapshot until state changes", () => {
    const store = createFavoritesStore();
    const initialSnapshot = store.getSnapshot();

    expect(store.getSnapshot()).toBe(initialSnapshot);

    store.toggleFavorite("recipe-1");

    expect(store.getSnapshot()).not.toBe(initialSnapshot);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it("adds a favorite and persists it", () => {
    const store = createFavoritesStore();

    store.toggleFavorite("recipe-1");

    expect(store.getSnapshot().favorites).toEqual(["recipe-1"]);
    expect(readFavorites()).toEqual(["recipe-1"]);
  });

  it("removes an existing favorite and persists the removal", () => {
    writeFavorites(["recipe-1", "recipe-2"]);

    const store = createFavoritesStore();

    store.toggleFavorite("recipe-1");

    expect(store.getSnapshot().favorites).toEqual(["recipe-2"]);
    expect(readFavorites()).toEqual(["recipe-2"]);
  });

  it("restores favorites when a new store is created", () => {
    const firstStore = createFavoritesStore();

    firstStore.toggleFavorite("recipe-1");

    const secondStore = createFavoritesStore();

    expect(secondStore.getSnapshot().favorites).toEqual(["recipe-1"]);
  });

  it("notifies all subscribers when favorites change", () => {
    const store = createFavoritesStore();
    const firstListener = vi.fn();
    const secondListener = vi.fn();

    store.subscribe(firstListener);
    store.subscribe(secondListener);

    store.toggleFavorite("recipe-1");

    expect(firstListener).toHaveBeenCalledTimes(1);
    expect(secondListener).toHaveBeenCalledTimes(1);
  });

  it("stops notifying unsubscribed listeners", () => {
    const store = createFavoritesStore();
    const listener = vi.fn();

    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.toggleFavorite("recipe-1");

    expect(listener).not.toHaveBeenCalled();
  });

  it("does not overwrite persisted favorites during initialization", () => {
    writeFavorites(["recipe-1"]);

    const writeSpy = vi.spyOn(Storage.prototype, "setItem");
    const store = createFavoritesStore();

    store.getServerSnapshot();
    store.getSnapshot();

    expect(writeSpy).not.toHaveBeenCalled();
    expect(readFavorites()).toEqual(["recipe-1"]);
  });

  it("continues functioning in memory when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    const store = createFavoritesStore();

    expect(store.getSnapshot()).toEqual({
      favorites: [],
      isReady: true,
    });

    store.toggleFavorite("recipe-1");

    expect(store.getSnapshot().favorites).toEqual(["recipe-1"]);

    store.toggleFavorite("recipe-1");

    expect(store.getSnapshot().favorites).toEqual([]);
  });
});
