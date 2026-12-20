// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { getFavorites, saveFavorites } from "@/lib/favorites";
import FavoriteButton from "./FavoriteButton";

const recipeProps = {
  recipeId: "recipe-1",
  recipeTitle: "Chocolate Chip Cookies",
};

const accessibleName = "Favorite Chocolate Chip Cookies";

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

function logIn() {
  localStorage.setItem(
    "flavorcraft-user",
    JSON.stringify({ name: "TestUser", email: "test@stud.noroff.no" }),
  );
}

describe("FavoriteButton", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders an outlined heart when the recipe is not saved", () => {
    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");
  });

  it("saves a recipe and preserves its accessible name when toggled", () => {
    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAccessibleName(accessibleName);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    expect(getFavorites()).toContain("recipe-1");
  });

  it("removes a saved recipe when clicked again", () => {
    saveFavorites(["recipe-1"]);

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAccessibleName(accessibleName);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");
    expect(getFavorites()).toEqual([]);
  });

  it("restores the saved state after remounting", () => {
    const { unmount } = render(<FavoriteButton {...recipeProps} />, {
      wrapper,
    });

    fireEvent.click(screen.getByRole("button", { name: accessibleName }));

    unmount();

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    expect(
      screen.getByRole("button", { name: accessibleName }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("preserves other saved recipes", () => {
    saveFavorites(["recipe-2"]);

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    fireEvent.click(screen.getByRole("button", { name: accessibleName }));

    expect(getFavorites()).toEqual(["recipe-2", "recipe-1"]);
  });

  it("synchronizes buttons representing the same recipe", () => {
    render(
      <>
        <FavoriteButton {...recipeProps} />
        <FavoriteButton {...recipeProps} />
      </>,
      { wrapper },
    );

    const buttons = screen.getAllByRole("button", {
      name: accessibleName,
    });

    expect(buttons).toHaveLength(2);

    fireEvent.click(buttons[0]);

    buttons.forEach((button) => {
      expect(button).toHaveAttribute("aria-pressed", "true");
    });
  });

  it("preserves the previous state and displays an error when localStorage is unavailable", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button.querySelector("path")).toHaveAttribute("fill", "none");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
  });

  it("preserves a saved favorite when removal fails", async () => {
    saveFavorites(["recipe-1"]);

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    expect(getFavorites()).toEqual(["recipe-1"]);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
  });

  it("clears the error after successfully retrying a failed save", async () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementationOnce(() => {
        throw new Error("Storage unavailable");
      });

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    setItemSpy.mockRestore();

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(getFavorites()).toContain("recipe-1");
    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  it("provides distinct accessible names for different recipes", () => {
    render(
      <>
        <FavoriteButton {...recipeProps} />
        <FavoriteButton recipeId="recipe-2" recipeTitle="French Knights" />
      </>,
      { wrapper },
    );

    expect(
      screen.getByRole("button", { name: accessibleName }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Favorite French Knights" }),
    ).toBeInTheDocument();
  });

  it("does not overwrite existing favorites when reading storage fails", async () => {
    saveFavorites(["recipe-2"]);

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const getItemSpy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");

    const button = screen.getByRole("button", {
      name: accessibleName,
    });

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(setItemSpy).not.toHaveBeenCalled();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );

    getItemSpy.mockRestore();

    expect(getFavorites()).toEqual(["recipe-2"]);
  });

  it("saves to the account and not localStorage when logged in", async () => {
    logIn();
    const mockFetch = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", mockFetch);

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", { name: accessibleName });
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: "recipe-1" }),
      });
    });
    expect(getFavorites()).toEqual([]);
  });

  it("asks to log in again when saving finds the session expired", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(null, { status: 401 })
          : new Response(JSON.stringify({ data: [] }), { status: 200 }),
      ),
    );

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", { name: accessibleName });
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);

    expect(
      await screen.findByText("Your session has expired. Please log in again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in again" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it("asks to log in again when favorites could not load for an expired session", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    );

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", { name: accessibleName });
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);

    expect(
      await screen.findByText("Your session has expired. Please log in again."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Log in again" }),
    ).toBeInTheDocument();
  });

  it("is disabled while its favorite request is in flight", async () => {
    logIn();
    let finishSave: (response: Response) => void = () => {};
    const mockFetch = vi.fn((_url: string, init?: RequestInit) =>
      init?.method
        ? new Promise<Response>((resolve) => {
            finishSave = resolve;
          })
        : Promise.resolve(
            new Response(JSON.stringify({ data: [] }), { status: 200 }),
          ),
    );
    vi.stubGlobal("fetch", mockFetch);

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", { name: accessibleName });
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);
    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-pressed", "true");

    finishSave(new Response(null, { status: 204 }));

    await waitFor(() => expect(button).toBeEnabled());
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(
      mockFetch.mock.calls.filter(([, init]) => init?.method),
    ).toHaveLength(1);
  });

  it("is disabled while account favorites load", () => {
    logIn();
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    expect(screen.getByRole("button", { name: accessibleName })).toBeDisabled();
  });

  it("reverts the heart and displays an error when the account request fails", async () => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        init?.method
          ? new Response(null, { status: 500 })
          : new Response(JSON.stringify({ data: [] }), { status: 200 }),
      ),
    );

    render(<FavoriteButton {...recipeProps} />, { wrapper });

    const button = screen.getByRole("button", { name: accessibleName });
    await waitFor(() => expect(button).toBeEnabled());

    fireEvent.click(button);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update favorites. Please try again.",
    );
    expect(button).toHaveAttribute("aria-pressed", "false");
  });
});
