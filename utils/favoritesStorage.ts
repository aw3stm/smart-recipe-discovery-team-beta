const FAVORITES_STORAGE_KEY = "flavorcraft:favorites";

export function readFavorites(): string[] {
  try {
    const stored = window.localStorage.getItem(FAVORITES_STORAGE_KEY);

    if (stored === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    if (
      !Array.isArray(parsed) ||
      !parsed.every((id) => typeof id === "string")
    ) {
      return [];
    }

    return [...new Set(parsed)];
  } catch {
    return [];
  }
}

export function writeFavorites(ids: string[]): boolean {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));

    return true;
  } catch {
    return false;
  }
}
