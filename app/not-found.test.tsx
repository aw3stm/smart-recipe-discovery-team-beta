// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound, { metadata } from "./not-found";

describe("Not-found page", () => {
  it("renders an accessible not-found heading", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeInTheDocument();
  });

  it("hides the 404 code from screen readers", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toHaveAttribute("aria-hidden", "true");
  });

  it("sets the page title", () => {
    expect(metadata.title).toBe("Page not found | FlavorCraft");
  });

  it("provides an explanation for the missing page", () => {
    render(<NotFound />);

    expect(
      screen.getByText(
        "This page is off the menu. It may have moved, or the link is wrong.",
      ),
    ).toBeInTheDocument();
  });

  it("provides a recovery link to the recipe feed", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  // Our theme defines --spacing-xs..2xl, so Tailwind v4 resolves max-w-xl
  // to 2rem and squeezes the card into a one-word-wide strip.
  it("does not use a max-width that collides with the spacing tokens", () => {
    render(<NotFound />);

    const card = screen.getByRole("region", { name: "Page not found" });
    expect(card.className).not.toMatch(/\bmax-w-(xs|sm|md|lg|xl|2xl)\b/);
  });
});
