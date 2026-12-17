// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { PantryListItem } from "@/types/PantryListItem";
import PantryList from "./PantryList";
import { useState } from "react";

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

  it("opens an inline edit form with existing ingredient values", () => {
    render(<PantryList items={items} onUpdate={vi.fn()} onDelete={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Milk" }));

    const form = screen.getByRole("form", {
      name: "Edit pantry item",
    });

    expect(within(form).getByLabelText("Ingredient name")).toHaveValue("Milk");

    expect(within(form).getByLabelText("Quantity")).toHaveValue(2);

    expect(within(form).getByLabelText("Unit")).toHaveValue("litres");

    expect(within(form).getByLabelText("Category")).toHaveValue("Dairy");
  });

  it("submits an updated ingredient with the correct ID", async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined);

    render(<PantryList items={items} onUpdate={onUpdate} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Milk" }));

    const form = screen.getByRole("form", {
      name: "Edit pantry item",
    });

    fireEvent.change(within(form).getByLabelText("Quantity"), {
      target: { value: "3" },
    });

    fireEvent.click(
      within(form).getByRole("button", {
        name: "Save changes",
      }),
    );

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledExactlyOnceWith("1", {
        name: "Milk",
        quantity: 3,
        unit: "litres",
        category: "Dairy",
      });

      expect(
        screen.queryByRole("form", {
          name: "Edit pantry item",
        }),
      ).not.toBeInTheDocument();

      expect(screen.getByRole("button", { name: "Edit Milk" })).toHaveFocus();
    });
  });

  it("allows inline editing to be cancelled without updating", () => {
    const onUpdate = vi.fn();

    render(<PantryList items={items} onUpdate={onUpdate} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Milk" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onUpdate).not.toHaveBeenCalled();

    expect(
      screen.queryByRole("form", {
        name: "Edit pantry item",
      }),
    ).not.toBeInTheDocument();
  });

  it("requires confirmation before deleting an ingredient", async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(<PantryList items={items} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete Milk" }));

    const confirmation = screen.getByRole("group", {
      name: "Delete Milk confirmation",
    });

    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: "Confirm delete",
      }),
    );

    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledExactlyOnceWith("1");

      expect(
        screen.queryByRole("group", {
          name: "Delete Milk confirmation",
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("allows deletion to be cancelled without removing an ingredient", () => {
    const onDelete = vi.fn();

    render(<PantryList items={items} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete Milk" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText("Milk")).toBeInTheDocument();

    expect(
      screen.queryByRole("group", {
        name: "Delete Milk confirmation",
      }),
    ).not.toBeInTheDocument();
  });

  it("disables item actions while a mutation is in progress", () => {
    render(
      <PantryList items={items} onUpdate={vi.fn()} onDelete={vi.fn()} busy />,
    );

    for (const item of items) {
      expect(
        screen.getByRole("button", {
          name: `Edit ${item.name}`,
        }),
      ).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: `Delete ${item.name}`,
        }),
      ).toBeDisabled();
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

  it("moves focus into the edit form and restores it on cancellation", () => {
    render(<PantryList items={items} onUpdate={vi.fn()} />);

    const editButton = screen.getByRole("button", {
      name: "Edit Milk",
    });

    editButton.focus();
    fireEvent.click(editButton);

    const form = screen.getByRole("form", {
      name: "Edit pantry item",
    });

    expect(within(form).getByLabelText("Ingredient name")).toHaveFocus();

    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("button", { name: "Edit Milk" })).toHaveFocus();
  });

  it("focuses the safer deletion control and restores focus on cancellation", () => {
    render(<PantryList items={items} onDelete={vi.fn()} />);

    const deleteButton = screen.getByRole("button", {
      name: "Delete Milk",
    });

    deleteButton.focus();
    fireEvent.click(deleteButton);

    const confirmation = screen.getByRole("group", {
      name: "Delete Milk confirmation",
    });

    const cancelButton = within(confirmation).getByRole("button", {
      name: "Cancel",
    });

    expect(cancelButton).toHaveFocus();

    fireEvent.click(cancelButton);

    expect(screen.getByRole("button", { name: "Delete Milk" })).toHaveFocus();
  });

  it.each([false, true])(
    "restores focus after successful deletion (last item: %s)",
    async (lastItem) => {
      function TestPantry() {
        const [currentItems, setCurrentItems] = useState(
          lastItem ? [items[0]] : items,
        );

        return (
          <PantryList
            items={currentItems}
            onDelete={async (id) => {
              setCurrentItems((previous) =>
                previous.filter((item) => item.id !== id),
              );
            }}
          />
        );
      }

      render(<TestPantry />);

      fireEvent.click(screen.getByRole("button", { name: "Delete Milk" }));

      fireEvent.click(
        screen.getByRole("button", {
          name: "Confirm delete",
        }),
      );

      await waitFor(() => {
        expect(screen.queryByText("Milk")).not.toBeInTheDocument();

        if (lastItem) {
          expect(
            screen.getByRole("region", {
              name: "Pantry ingredients",
            }),
          ).toHaveFocus();
        } else {
          expect(
            screen.getByRole("button", {
              name: "Delete Carrots",
            }),
          ).toHaveFocus();
        }
      });
    },
  );
});
