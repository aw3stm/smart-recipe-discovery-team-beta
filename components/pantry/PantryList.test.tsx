// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { PantryListItem } from "@/types/PantryListItem";
import PantryList from "./PantryList";

const items: PantryListItem[] = [
  {
    id: "1",
    name: "Milk",
    quantity: 2,
    unit: "litres",
    category: "Dairy",
  },
  {
    id: "2",
    name: "Carrots",
    quantity: 500,
    unit: "g",
    category: "Produce",
  },
  {
    id: "3",
    name: "Cheese",
    quantity: 200,
    unit: "g",
    category: "Dairy",
  },
];

describe("PantryList", () => {
  it("renders an accessible pantry ingredients region", () => {
    render(<PantryList items={items} />);

    expect(
      screen.getByRole("region", { name: "Pantry ingredients" }),
    ).toBeInTheDocument();
  });

  it("displays ingredient names, quantities and units", () => {
    render(<PantryList items={items} />);

    expect(screen.getByText("Milk")).toBeInTheDocument();
    expect(screen.getByText("2 litres")).toBeInTheDocument();
    expect(screen.getByText("Carrots")).toBeInTheDocument();
    expect(screen.getByText("500 g")).toBeInTheDocument();
    expect(screen.getByText("Cheese")).toBeInTheDocument();
    expect(screen.getByText("200 g")).toBeInTheDocument();
  });

  it("renders ingredients in semantic category lists", () => {
    render(<PantryList items={items} />);

    const lists = screen.getAllByRole("list");

    expect(lists).toHaveLength(2);

    expect(within(lists[0]).getByText("Carrots")).toBeInTheDocument();
    expect(within(lists[1]).getByText("Milk")).toBeInTheDocument();
    expect(within(lists[1]).getByText("Cheese")).toBeInTheDocument();

    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("renders category headings in the approved order", () => {
    render(<PantryList items={items} />);

    const headings = screen.getAllByRole("heading", { level: 2 });

    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Produce",
      "Dairy",
    ]);
  });

  it("does not display empty categories", () => {
    render(<PantryList items={items} />);

    for (const category of ["Protein", "Grain", "Condiment", "Other"]) {
      expect(
        screen.queryByRole("heading", { name: category }),
      ).not.toBeInTheDocument();
    }
  });

  it("displays unsupported categories under Other", () => {
    render(
      <PantryList
        items={[
          {
            id: "4",
            name: "Paprika",
            quantity: 50,
            unit: "g",
            category: "Spices",
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Other" })).toBeInTheDocument();

    expect(screen.getByText("Paprika")).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Spices" }),
    ).not.toBeInTheDocument();
  });

  it("displays accessible feedback when the pantry is empty", () => {
    render(<PantryList items={[]} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Your pantry is empty.",
    );

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
