"use client";

import { useEffect, useId, useRef, useState } from "react";
import SearchIcon from "@/components/icons/SearchIcon";

const SEARCH_DEBOUNCE_MS = 300;

type RecipeSearchProps = {
  onSearch: (query: string) => void;
};

export default function RecipeSearch({ onSearch }: RecipeSearchProps) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  function cancelPendingSearch() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function handleChange(value: string) {
    setQuery(value);
    cancelPendingSearch();

    if (!value) {
      onSearch("");
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onSearchRef.current(value.trim().toLowerCase());
    }, SEARCH_DEBOUNCE_MS);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <div role="search" aria-label="Recipe search">
      <label htmlFor={inputId} className="mb-1 block font-semibold">
        Search recipes
      </label>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-3.5 left-3" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => handleChange(event.target.value)}
          placeholder="Search by name or description"
          className="h-12 w-full rounded-lg border border-text/50 bg-foreground pr-3 pl-10 shadow-sm placeholder:text-text/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>
    </div>
  );
}
