"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import type { AuthUser } from "@/types/AuthUser";
import type { Recipe } from "@/types/Recipe";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import {
  fetchAccountFavorites,
  moveLocalFavoritesToAccount,
  removeAccountFavorite,
  saveAccountFavorite,
} from "@/lib/account-favorites";

const LOAD_ERROR = "Could not load favorites. Please try again.";

interface FavoritesContextType {
  favoriteIds: string[];
  favoriteRecipes: Recipe[] | null;
  pendingIds: string[];
  isLoading: boolean;
  error: string | null;
  toggleFavorite: (recipeId: string) => Promise<boolean>;
  retry: () => void;
}

interface AccountFavorites {
  user: AuthUser;
  ids: string[] | null;
  recipes: Recipe[];
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

function withRecipe(current: AccountFavorites | null, recipe: Recipe) {
  return current && !current.recipes.some(({ id }) => id === recipe.id)
    ? { ...current, recipes: [...current.recipes, recipe] }
    : current;
}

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
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  // A ref, so two clicks in the same render cannot both start a request.
  const pending = useRef(new Set<string>());

  const loaded = user && account?.user === user ? account : null;
  const accountIds = loaded?.ids ?? null;
  const isLoading = user ? loaded === null : localIds === undefined;

  const favoriteIds = (user ? accountIds : localIds) ?? [];
  const failedToLoad = user
    ? loaded !== null && accountIds === null
    : localIds === null;
  const error = failedToLoad ? LOAD_ERROR : null;

  // Logged in, the Favorites page shows the recipes the favorites API returns.
  const favoriteRecipes = user
    ? (loaded?.recipes ?? []).filter((recipe) =>
        favoriteIds.includes(recipe.id),
      )
    : null;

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
      .then((recipes) => ({ ids: recipes.map((recipe) => recipe.id), recipes }))
      .catch(() => ({ ids: null, recipes: [] }))
      .then((favorites) => {
        if (isCurrent) {
          setAccount({ user, ...favorites });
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

    if (pending.current.has(recipeId)) {
      return true;
    }

    function flip(current: AccountFavorites | null) {
      return current?.user === user && current.ids
        ? { ...current, ids: toggled(current.ids, recipeId) }
        : current;
    }

    const isSaving = !accountIds.includes(recipeId);

    setAccount(flip);
    pending.current.add(recipeId);
    setPendingIds([...pending.current]);

    try {
      if (isSaving) {
        const recipe = await saveAccountFavorite(recipeId);

        if (recipe) {
          setAccount((current) => withRecipe(current, recipe));
        }
      } else {
        await removeAccountFavorite(recipeId);
      }

      return true;
    } catch {
      setAccount(flip);
      return false;
    } finally {
      pending.current.delete(recipeId);
      setPendingIds([...pending.current]);
    }
  }

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        favoriteRecipes,
        pendingIds,
        isLoading,
        error,
        toggleFavorite,
        retry,
      }}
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
