// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import PantryPage, { metadata } from "./page";

const { mockCookies, mockGetCookie } = vi.hoisted(() => ({
  mockCookies: vi.fn(),
  mockGetCookie: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mockCookies,
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("@/components/pantry/PantryView", () => ({
  default: () => <div>Pantry view</div>,
}));

const REDIRECT_ERROR = new Error("Redirect to login");
const TEST_ACCESS_TOKEN = "mock-access-token";

describe("Pantry page", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockCookies.mockResolvedValue({
      get: mockGetCookie,
    });

    mockGetCookie.mockReturnValue({
      name: "accessToken",
      value: TEST_ACCESS_TOKEN,
    });

    vi.mocked(redirect).mockImplementation(() => {
      throw REDIRECT_ERROR;
    });
  });

  it.each([undefined, "", "   "])(
    "redirects to login when the access token is invalid: %j",
    async (token) => {
      mockGetCookie.mockReturnValue(
        token === undefined ? undefined : { name: "accessToken", value: token },
      );

      await expect(PantryPage()).rejects.toBe(REDIRECT_ERROR);

      expect(redirect).toHaveBeenCalledExactlyOnceWith("/login");
    },
  );

  it("renders the pantry heading when an access token is present", async () => {
    render(await PantryPage());

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "My Pantry",
      }),
    ).toBeInTheDocument();

    expect(mockCookies).toHaveBeenCalledTimes(1);
    expect(mockGetCookie).toHaveBeenCalledExactlyOnceWith("accessToken");
    expect(redirect).not.toHaveBeenCalled();
  });

  it("provides a navigation link back to the recipe feed", async () => {
    render(await PantryPage());

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("renders the pantry view for an authenticated user", async () => {
    render(await PantryPage());

    expect(screen.getByText("Pantry view")).toBeInTheDocument();
  });

  it("provides pantry-specific page metadata", () => {
    expect(metadata.title).toBe("My Pantry | FlavorCraft");
    expect(metadata.description).toBe(
      "Manage your pantry ingredients, keep track of quantities and reduce food waste.",
    );
  });
});
