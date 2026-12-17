// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import About from "./page";

describe("About page", () => {
  it("renders the main heading", () => {
    render(<About />);

    expect(
      screen.getByRole("heading", {
        name: "FlavorCraft Labs",
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it("renders all four feature cards", () => {
    render(<About />);

    expect(
      screen.getByRole("heading", { name: "Smarter recipe discovery" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Less food waste" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Designed for everyday life" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Fewer distractions" }),
    ).toBeInTheDocument();
  });

  it("renders a back to recipes link with the correct destination", () => {
    render(<About />);

    expect(
      screen.getByRole("link", { name: "Back to recipes" }),
    ).toHaveAttribute("href", "/");
  });

  it("renders an explore recipes link with the correct destination", () => {
    render(<About />);

    expect(
      screen.getByRole("link", { name: "Explore recipes" }),
    ).toHaveAttribute("href", "/");
  });
});
