// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RecipeFilters from "./RecipeFilters";

const defaultProps = {
  categories: ["Dinner", "Lunch"],
  tags: ["Quick", "Vegetarian"],
  category: "",
  tag: "",
  onCategoryChange: vi.fn(),
  onTagChange: vi.fn(),
  onClear: vi.fn(),
};

describe("RecipeFilters", () => {
  it("renders the category and tag options", () => {
    render(<RecipeFilters {...defaultProps} />);

    expect(screen.getByRole("combobox", { name: "Category" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Tag" })).toHaveValue("");
    expect(screen.getByRole("option", { name: "Lunch" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Vegetarian" }),
    ).toBeInTheDocument();
  });

  it("calls the change handlers with the selected values", () => {
    const onCategoryChange = vi.fn();
    const onTagChange = vi.fn();

    render(
      <RecipeFilters
        {...defaultProps}
        onCategoryChange={onCategoryChange}
        onTagChange={onTagChange}
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Category" }), {
      target: { value: "Dinner" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Tag" }), {
      target: { value: "Vegetarian" },
    });

    expect(onCategoryChange).toHaveBeenCalledWith("Dinner");
    expect(onTagChange).toHaveBeenCalledWith("Vegetarian");
  });

  it("only shows the clear button when a filter is active", () => {
    const { rerender } = render(<RecipeFilters {...defaultProps} />);

    expect(
      screen.queryByRole("button", { name: "Clear filters" }),
    ).not.toBeInTheDocument();

    rerender(<RecipeFilters {...defaultProps} tag="Quick" />);

    expect(
      screen.getByRole("button", { name: "Clear filters" }),
    ).toBeInTheDocument();
  });

  it("clears the filters and moves focus to the category filter", () => {
    const onClear = vi.fn();

    render(<RecipeFilters {...defaultProps} tag="Quick" onClear={onClear} />);

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveFocus();
  });
});
