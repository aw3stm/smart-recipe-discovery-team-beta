// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ContactPage, { metadata } from "./page";

describe("Contact page", () => {
  it("renders the contact heading", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Let's talk!" }),
    ).toBeInTheDocument();
  });

  it("provides a navigation link back to the recipe feed", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("shows the back arrow from the design on the back link", () => {
    render(<ContactPage />);

    const backLink = screen.getByRole("link", { name: "Back to recipes" });
    expect(backLink.querySelector("svg")).toBeInTheDocument();
  });

  it("draws the back arrow at the Figma size, 8 wide and 14 tall", () => {
    render(<ContactPage />);

    const arrow = screen
      .getByRole("link", { name: "Back to recipes" })
      .querySelector("svg");
    expect(arrow).toHaveAttribute("viewBox", "0 0 8 14");
    expect(arrow).toHaveClass("h-3.5", "w-2");
  });

  it("sits the back link closer under the header, as in the design", () => {
    render(<ContactPage />);

    expect(screen.getByRole("link", { name: "Back to recipes" })).toHaveClass(
      "-mt-sm",
      "-ml-sm",
    );
  });

  it("introduces why visitors can get in touch", () => {
    render(<ContactPage />);

    expect(screen.getByText(/At FlavorCraft Labs/)).toBeInTheDocument();
    expect(screen.getByText(/we're here to listen/i)).toBeInTheDocument();
  });

  it("starts 'At FlavorCraft Labs' on a new line, as in the design", () => {
    render(<ContactPage />);

    const intro = screen.getByText(/At FlavorCraft Labs/);
    expect(intro.innerHTML).toMatch(/hear from you!\s*<br>\s*At FlavorCraft/);
  });

  it("lists the ways the team can help, as in the design", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("heading", { level: 2, name: "General support" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", {
        level: 2,
        name: "Feedback & suggestions",
      }),
    ).toHaveLength(2);
  });

  it("shows the contact form under its own heading", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("region", { name: "Send us a message" }),
    ).toContainElement(screen.getByRole("button", { name: "Send message" }));
  });

  it("keeps body text at the global body size on every screen", () => {
    render(<ContactPage />);

    const texts = [
      screen.getByText(/At FlavorCraft Labs/),
      screen.getByText(/Together, we can create/),
      screen.getByRole("heading", { level: 2, name: "General support" }),
    ];
    for (const el of texts) {
      expect(el.className).not.toMatch(/text-small/);
    }
  });

  it("has a unique page title and meta description", () => {
    expect(metadata.title).toBe("Contact | FlavorCraft");
    expect(metadata.description).toMatch(/feedback/i);
  });
});
