// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PantryItemForm from "./PantryItemForm";

const item = {
  name: "Tomatoes",
  quantity: 2,
  unit: "whole",
  category: "Produce",
};

function fillForm(quantity = "0.5") {
  fireEvent.change(screen.getByLabelText("Ingredient name"), {
    target: { value: " Tomatoes " },
  });

  fireEvent.change(screen.getByLabelText("Quantity"), {
    target: { value: quantity },
  });

  fireEvent.change(screen.getByLabelText("Unit"), {
    target: { value: " kg " },
  });

  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "Produce" },
  });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Add item" }));
}

describe("PantryItemForm", () => {
  it("renders labelled inputs and approved categories", () => {
    render(<PantryItemForm onSubmit={vi.fn()} />);

    expect(screen.getByLabelText("Ingredient name")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity")).toBeInTheDocument();
    expect(screen.getByLabelText("Unit")).toBeInTheDocument();
    expect(screen.getByLabelText("Category")).toBeInTheDocument();

    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual([
      "Select category",
      "Produce",
      "Dairy",
      "Protein",
      "Grain",
      "Condiment",
      "Other",
    ]);
  });

  it("prevents submission when externally disabled", () => {
    const onSubmit = vi.fn();

    render(<PantryItemForm initialItem={item} onSubmit={onSubmit} disabled />);

    expect(screen.getByLabelText("Ingredient name")).toBeDisabled();
    expect(screen.getByLabelText("Quantity")).toBeDisabled();
    expect(screen.getByLabelText("Unit")).toBeDisabled();
    expect(screen.getByLabelText("Category")).toBeDisabled();

    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();

    fireEvent.submit(screen.getByRole("form", { name: "Edit pantry item" }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("requires explicit category selection for unsupported categories", () => {
    const onSubmit = vi.fn();

    render(
      <PantryItemForm
        initialItem={{ ...item, category: "Spices" }}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByLabelText("Category")).toHaveValue("");

    expect(
      screen.getByText(
        "Current category: Spices. Select an approved category before saving.",
      ),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Quantity"), {
      target: { value: "3" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please select a valid category.",
    );

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("allows explicit replacement of an unsupported category", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <PantryItemForm
        initialItem={{ ...item, category: "Spices" }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "Other" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        ...item,
        category: "Other",
      });
    });
  });

  it.each([
    ["Ingredient name", 101, "Ingredient name cannot exceed 100 characters."],
    ["Unit", 51, "Unit cannot exceed 50 characters."],
  ])("rejects oversized %s values", (label, length, message) => {
    const onSubmit = vi.fn();

    render(<PantryItemForm onSubmit={onSubmit} />);

    fillForm();

    fireEvent.change(screen.getByLabelText(label), {
      target: { value: "a".repeat(length) },
    });

    submit();

    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("announces an empty ingredient name error", () => {
    const onSubmit = vi.fn();

    render(<PantryItemForm onSubmit={onSubmit} />);

    submit();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingredient name is required.",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(["", "0", "-1"])("rejects invalid quantity %j", (quantity) => {
    const onSubmit = vi.fn();

    render(<PantryItemForm onSubmit={onSubmit} />);

    fillForm(quantity);
    submit();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Quantity must be a positive number.",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits trimmed values and accepts fractional quantities", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<PantryItemForm onSubmit={onSubmit} />);

    fillForm();
    submit();

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        name: "Tomatoes",
        quantity: 0.5,
        unit: "kg",
        category: "Produce",
      });

      expect(screen.getByLabelText("Ingredient name")).toHaveValue("");
    });
  });

  it("prefills and updates existing ingredients", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<PantryItemForm initialItem={item} onSubmit={onSubmit} />);

    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Tomatoes");
    expect(screen.getByLabelText("Quantity")).toHaveValue(2);
    expect(screen.getByLabelText("Unit")).toHaveValue("whole");
    expect(screen.getByLabelText("Category")).toHaveValue("Produce");

    fireEvent.change(screen.getByLabelText("Quantity"), {
      target: { value: "3" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        ...item,
        quantity: 3,
      });
    });
  });

  it("preserves form values after a failed request", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Request failed"));

    render(<PantryItemForm onSubmit={onSubmit} />);

    fillForm();
    submit();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Add item" })).toBeEnabled();
    });

    expect(screen.getByLabelText("Ingredient name")).toHaveValue(" Tomatoes ");
  });

  it("prevents duplicate submissions while saving", async () => {
    let finish: () => void = () => {};

    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );

    render(<PantryItemForm onSubmit={onSubmit} />);

    fillForm();
    submit();

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();

    expect(screen.getByLabelText("Quantity")).toBeDisabled();

    fireEvent.submit(screen.getByRole("form", { name: "Add pantry item" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);

    finish();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Add item" })).toBeEnabled();
    });
  });

  it("allows editing to be cancelled", () => {
    const onCancel = vi.fn();
    const onSubmit = vi.fn();

    render(
      <PantryItemForm
        initialItem={item}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
