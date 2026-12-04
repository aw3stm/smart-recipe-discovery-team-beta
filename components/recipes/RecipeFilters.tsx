"use client";

import { useId, useRef } from "react";
import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import { Button } from "@/components/ui/Button";

interface FilterSelectProps {
  label: string;
  allLabel: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  selectRef?: React.Ref<HTMLSelectElement>;
}

function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
  selectRef,
}: FilterSelectProps) {
  const selectId = useId();
  const activeStyles = value
    ? "border-primary bg-secondary font-semibold"
    : "border-text/50 bg-foreground";

  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={selectId} className="mb-1 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          ref={selectRef}
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-12 w-full cursor-pointer appearance-none rounded-lg border pr-10 pl-3 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${activeStyles}`}
        >
          <option value="">{allLabel}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-3.5 right-3" />
      </div>
    </div>
  );
}

interface RecipeFiltersProps {
  categories: string[];
  tags: string[];
  category: string;
  tag: string;
  onCategoryChange: (category: string) => void;
  onTagChange: (tag: string) => void;
  onClear: () => void;
}

export default function RecipeFilters({
  categories,
  tags,
  category,
  tag,
  onCategoryChange,
  onTagChange,
  onClear,
}: RecipeFiltersProps) {
  const categoryRef = useRef<HTMLSelectElement>(null);

  function handleClear() {
    onClear();
    categoryRef.current?.focus();
  }

  return (
    <div
      role="group"
      aria-label="Recipe filters"
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <FilterSelect
        label="Category"
        allLabel="All categories"
        options={categories}
        value={category}
        onChange={onCategoryChange}
        selectRef={categoryRef}
      />
      <FilterSelect
        label="Tag"
        allLabel="All tags"
        options={tags}
        value={tag}
        onChange={onTagChange}
      />

      {(category || tag) && (
        <Button variant="secondary" className="h-12" onClick={handleClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
