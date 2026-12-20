"use client";

import { useState } from "react";
import RecipeCard from "@/components/RecipeCard";
import RecipeFilters from "@/components/recipes/RecipeFilters";
import RecipeGrid from "@/components/RecipeGrid";
import RecipeSearch from "@/components/recipes/RecipeSearch";
import EmptyState from "@/components/states/EmptyState";
import type { Recipe } from "@/types/Recipe";
import { filterRecipes, getFilterOptions } from "@/utils/filterRecipes";

interface RecipeExplorerProps {
  recipes: Recipe[];
}

export default function RecipeExplorer({ recipes }: RecipeExplorerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");

  const categories = getFilterOptions(recipes.map((recipe) => recipe.category));
  const tags = getFilterOptions(recipes.flatMap((recipe) => recipe.tags));
  const filteredRecipes = filterRecipes(recipes, { query, category, tag });

  function clearFilters() {
    setCategory("");
    setTag("");
  }

  return (
    <>
      <div className="my-6 grid gap-4 lg:grid-cols-2">
        <RecipeSearch onSearch={setQuery} />
        <RecipeFilters
          categories={categories}
          tags={tags}
          category={category}
          tag={tag}
          onCategoryChange={setCategory}
          onTagChange={setTag}
          onClear={clearFilters}
        />
      </div>

      {filteredRecipes.length === 0 ? (
        <EmptyState message="No recipes match your search or filters." />
      ) : (
        <RecipeGrid>
          {filteredRecipes.map((recipe, index) => (
            <li key={recipe.id}>
              <RecipeCard recipe={recipe} prioritizeImage={index === 0} />
            </li>
          ))}
        </RecipeGrid>
      )}
    </>
  );
}
