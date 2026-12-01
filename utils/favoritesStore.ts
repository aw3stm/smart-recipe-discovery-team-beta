import { readFavorites, writeFavorites } from "./favoritesStorage";

type FavoritesSnapshot = {
  favorites: readonly string[];
  isReady: boolean;
};

const serverSnapshot: FavoritesSnapshot = {
  favorites: [],
  isReady: false,
};

export function createFavoritesStore() {
  let snapshot = serverSnapshot;

  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  function getSnapshot(): FavoritesSnapshot {
    if (!snapshot.isReady && typeof window !== "undefined") {
      snapshot = {
        favorites: readFavorites(),
        isReady: true,
      };
    }

    return snapshot;
  }

  function getServerSnapshot(): FavoritesSnapshot {
    return serverSnapshot;
  }

  function toggleFavorite(id: string): void {
    const { favorites, isReady } = getSnapshot();

    if (!isReady) {
      return;
    }

    const updated = favorites.includes(id)
      ? favorites.filter((favoriteId) => favoriteId !== id)
      : [...favorites, id];

    snapshot = {
      favorites: updated,
      isReady: true,
    };

    writeFavorites(updated);

    listeners.forEach((listener) => listener());
  }

  return {
    subscribe,
    getSnapshot,
    getServerSnapshot,
    toggleFavorite,
  };
}
