"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import type { AuthUser } from "@/types/AuthUser";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import {
  fetchAccountFavorites,
  moveLocalFavoritesToAccount,
  removeAccountFavorite,
  saveAccountFavorite,
} from "@/lib/accountFavorites";

const LOAD_ERROR = "Could not load favorites. Please try again.";

interface FavoritesContextType {
  favoriteIds: string[];
  isLoading: boolean;
  error: string | null;
  toggleFavorite: (recipeId: string) => Promise<boolean>;
  retry: () => void;
}

interface AccountFavorites {
  user: AuthUser;
  ids: string[] | null;
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

function toggled(ids: string[], recipeId: string) {
  return ids.includes(recipeId)
    ? ids.filter((id) => id !== recipeId)
    : [...ids, recipeId];
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [localIds, setLocalIds] = useState<string[] | null | undefined>();
  const [account, setAccount] = useState<AccountFavorites | null>(null);
  const [loadCount, setLoadCount] = useState(0);

  const loaded = user && account?.user === user ? account : null;
  const accountIds = loaded?.ids ?? null;
  const isLoading = user ? loaded === null : localIds === undefined;

  const favoriteIds = (user ? accountIds : localIds) ?? [];
  const failedToLoad = user
    ? loaded !== null && accountIds === null
    : localIds === null;
  const error = failedToLoad ? LOAD_ERROR : null;

  useEffect(() => {
    if (user) {
      return;
    }

    function syncLocalFavorites() {
      setLocalIds(getFavorites());
    }

    syncLocalFavorites();

    window.addEventListener("storage", syncLocalFavorites);
    window.addEventListener("favorites-changed", syncLocalFavorites);

    return () => {
      window.removeEventListener("storage", syncLocalFavorites);
      window.removeEventListener("favorites-changed", syncLocalFavorites);
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }

    let isCurrent = true;

    moveLocalFavoritesToAccount()
      .then(fetchAccountFavorites)
      .then((recipes) => recipes.map((recipe) => recipe.id))
      .catch(() => null)
      .then((ids) => {
        if (isCurrent) {
          setAccount({ user, ids });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [user, loadCount]);

  function retry() {
    if (!user) {
      window.dispatchEvent(new Event("favorites-changed"));
      return;
    }

    setAccount(null);
    setLoadCount((count) => count + 1);
  }

  async function toggleFavorite(recipeId: string) {
    if (!user) {
      const favorites = getFavorites();

      if (favorites === null || !saveFavorites(toggled(favorites, recipeId))) {
        return false;
      }

      window.dispatchEvent(new Event("favorites-changed"));
      return true;
    }

    if (accountIds === null) {
      return false;
    }

    function flip(current: AccountFavorites | null) {
      return current?.user === user && current.ids
        ? { ...current, ids: toggled(current.ids, recipeId) }
        : current;
    }

    const isSaving = !accountIds.includes(recipeId);

    setAccount(flip);

    try {
      if (isSaving) {
        await saveAccountFavorite(recipeId);
      } else {
        await removeAccountFavorite(recipeId);
      }

      return true;
    } catch {
      setAccount(flip);
      return false;
    }
  }

  return (
    <FavoritesContext.Provider
      value={{ favoriteIds, isLoading, error, toggleFavorite, retry }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error("useFavorites must be used within FavoritesProvider");
  }

  return context;
}
