// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import SiteFooter from "./SiteFooter";

describe("SiteFooter", () => {
  it("renders a contentinfo landmark", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("shows copyright with the current year and team credit", () => {
    render(<SiteFooter />);
    const year = new Date().getFullYear();

    expect(
      screen.getByText(new RegExp(`© ${year} FlavorCraft Labs`)),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/a student project from Team Beta/),
    ).toBeInTheDocument();
  });

  it("links to the Noroff API docs in a new tab", () => {
    render(<SiteFooter />);
    const apiLink = screen.getByRole("link", {
      name: /Noroff Recipe Book API/,
    });

    expect(apiLink).toHaveAttribute(
      "href",
      "https://docs.noroff.dev/docs/v2/recipe-book/recipes",
    );
    expect(apiLink).toHaveAttribute("target", "_blank");
    expect(apiLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("has a cookie settings button and a cookie policy link", () => {
    render(<SiteFooter />);

    expect(
      screen.getByRole("button", { name: /cookie settings/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute(
      "href",
      "/cookie-policy",
    );
  });
});
