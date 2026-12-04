"use client";

import { useEffect, useId, useRef, useState } from "react";
import SearchIcon from "@/components/icons/SearchIcon";
import { Button } from "@/components/ui/Button";

const SEARCH_DEBOUNCE_MS = 300;

type RecipeSearchProps = {
  onSearch: (query: string) => void;
};

export default function RecipeSearch({ onSearch }: RecipeSearchProps) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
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

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onSearchRef.current(value.trim().toLowerCase());
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleClear() {
    cancelPendingSearch();
    setQuery("");
    onSearch("");
    inputRef.current?.focus();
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

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute top-3.5 left-3" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            placeholder="Search by name or description"
            className="h-12 w-full rounded-lg border border-text/50 bg-foreground pr-3 pl-10 shadow-sm placeholder:text-text/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        <Button variant="secondary" className="h-12" onClick={handleClear}>
          Clear search
        </Button>
      </div>
    </div>
  );
}
