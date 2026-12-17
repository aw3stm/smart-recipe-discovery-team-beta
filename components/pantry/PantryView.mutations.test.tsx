// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import PantryView from "./PantryView";

const item = {
  id: "pantry-item-1",
  name: "Tomatoes",
  quantity: 2,
  unit: "kg",
  category: "Produce",
};

const mockFetch = vi.fn<typeof fetch>();

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fillAddForm() {
  const form = await screen.findByRole("form", {
    name: "Add pantry item",
  });

  fireEvent.change(within(form).getByLabelText("Ingredient name"), {
    target: { value: item.name },
  });

  fireEvent.change(within(form).getByLabelText("Quantity"), {
    target: { value: String(item.quantity) },
  });

  fireEvent.change(within(form).getByLabelText("Unit"), {
    target: { value: item.unit },
  });

  fireEvent.change(within(form).getByLabelText("Category"), {
    target: { value: item.category },
  });

  return form;
}

async function submitAddForm() {
  const form = await fillAddForm();

  fireEvent.click(within(form).getByRole("button", { name: "Add item" }));
}

async function openEditForm() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Edit Tomatoes",
    }),
  );

  return screen.getByRole("form", {
    name: "Edit pantry item",
  });
}

async function confirmDelete() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Delete Tomatoes",
    }),
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: "Confirm delete",
    }),
  );
}

describe("PantryView mutations", () => {
  it("adds an ingredient without reloading the pantry", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [] }))
      .mockResolvedValueOnce(Response.json({ data: item }, { status: 201 }));

    render(<PantryView />);

    await submitAddForm();

    expect(
      await screen.findByText("Ingredient added to your pantry."),
    ).toBeInTheDocument();

    const list = screen.getByRole("region", {
      name: "Pantry ingredients",
    });

    expect(within(list).getByText("Tomatoes")).toBeInTheDocument();
    expect(within(list).getByText("2 kg")).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "/api/pantry",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        body: JSON.stringify({
          name: "Tomatoes",
          quantity: 2,
          unit: "kg",
          category: "Produce",
        }),
      }),
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("updates an ingredient and moves it to another category", async () => {
    const updated = {
      ...item,
      quantity: 0.5,
      category: "Other",
    };

    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [item] }))
      .mockResolvedValueOnce(Response.json({ data: updated }));

    render(<PantryView />);

    const form = await openEditForm();

    fireEvent.change(within(form).getByLabelText("Quantity"), {
      target: { value: "0.5" },
    });

    fireEvent.change(within(form).getByLabelText("Category"), {
      target: { value: "Other" },
    });

    fireEvent.click(
      within(form).getByRole("button", {
        name: "Save changes",
      }),
    );

    expect(
      await screen.findByText("Pantry ingredient updated."),
    ).toBeInTheDocument();

    expect(screen.getByText("0.5 kg")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Other" })).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Produce" }),
    ).not.toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/pantry/${item.id}`,
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({
          name: "Tomatoes",
          quantity: 0.5,
          unit: "kg",
          category: "Other",
        }),
      }),
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("removes an ingredient after confirmed deletion", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [item] }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    render(<PantryView />);

    await confirmDelete();

    expect(
      await screen.findByText("Ingredient removed from your pantry."),
    ).toBeInTheDocument();

    expect(screen.queryByText("Tomatoes")).not.toBeInTheDocument();

    expect(screen.getByText("Your pantry is empty.")).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/pantry/${item.id}`,
      expect.objectContaining({
        method: "DELETE",
      }),
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("preserves add form values when creation fails", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [] }))
      .mockResolvedValueOnce(new Response(null, { status: 502 }));

    render(<PantryView />);

    await submitAddForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to save your pantry item.",
    );

    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Tomatoes");

    expect(screen.getByRole("button", { name: "Add item" })).toBeEnabled();
  });

  it("preserves the original item and edit draft when updating fails", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [item] }))
      .mockResolvedValueOnce(new Response(null, { status: 502 }));

    render(<PantryView />);

    const form = await openEditForm();

    fireEvent.change(within(form).getByLabelText("Quantity"), {
      target: { value: "3" },
    });

    fireEvent.click(
      within(form).getByRole("button", {
        name: "Save changes",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to save your pantry item.",
    );

    expect(screen.getByText("2 kg")).toBeInTheDocument();

    expect(within(form).getByLabelText("Quantity")).toHaveValue(3);

    expect(
      within(form).getByRole("button", {
        name: "Save changes",
      }),
    ).toBeEnabled();
  });

  it("preserves the ingredient when deletion fails", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [item] }))
      .mockResolvedValueOnce(new Response(null, { status: 502 }));

    render(<PantryView />);

    await confirmDelete();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to delete your pantry item.",
    );

    expect(screen.getByText("Tomatoes")).toBeInTheDocument();

    expect(
      screen.getByRole("group", {
        name: "Delete Tomatoes confirmation",
      }),
    ).toBeInTheDocument();
  });

  it("provides login recovery when authentication expires", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [] }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    render(<PantryView />);

    await submitAddForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your session has expired.",
    );

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );

    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Tomatoes");
  });

  it("rejects malformed successful mutation responses", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [] }))
      .mockResolvedValueOnce(
        Response.json({ data: { id: "invalid-item" } }, { status: 201 }),
      );

    render(<PantryView />);

    await submitAddForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to save your pantry item.",
    );

    expect(screen.getByText("Your pantry is empty.")).toBeInTheDocument();

    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Tomatoes");
  });

  it("disables other mutations while saving an ingredient", async () => {
    let resolve!: (response: Response) => void;

    const pending = new Promise<Response>((resolvePromise) => {
      resolve = resolvePromise;
    });

    mockFetch
      .mockResolvedValueOnce(Response.json({ data: [item] }))
      .mockReturnValueOnce(pending);

    render(<PantryView />);

    await submitAddForm();

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Edit Tomatoes" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Delete Tomatoes" }),
    ).toBeDisabled();

    expect(mockFetch).toHaveBeenCalledTimes(2);

    await act(async () => {
      resolve(
        Response.json(
          { data: { ...item, id: "pantry-item-2" } },
          { status: 201 },
        ),
      );
    });

    expect(screen.getByRole("button", { name: "Add item" })).toBeEnabled();

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
