const STORAGE_KEY = "flavorcraft-favorites";

export function getFavorites(): string[] | null {
  let stored: string | null;

  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }

  if (!stored) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}
