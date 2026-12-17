// @vitest-environment jsdom

import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import SiteHeader from "./SiteHeader";
import { AuthProvider } from "@/context/AuthContext";

const { pathname, push } = vi.hoisted(() => ({
  pathname: { current: "/" },
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
  useRouter: () => ({ push }),
}));

function renderHeader() {
  return render(<SiteHeader />, { wrapper: AuthProvider });
}

describe("SiteHeader", () => {
  beforeEach(() => {
    pathname.current = "/";
    push.mockClear();
    localStorage.clear();
  });

  it("renders a banner landmark with a logo linking home", () => {
    renderHeader();
    const header = screen.getByRole("banner");

    expect(
      within(header).getByRole("link", { name: "FlavorCraft Labs" }),
    ).toHaveAttribute("href", "/");
  });

  it("renders the main navigation links", () => {
    renderHeader();
    const nav = screen.getByRole("navigation", { name: "Main" });

    expect(
      within(nav).getByRole("link", { name: "My Favorites" }),
    ).toHaveAttribute("href", "/favorites");
    expect(within(nav).getByRole("link", { name: "About us" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(within(nav).getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  it("links to the Contact page from the main navigation", () => {
    render(<SiteHeader />, { wrapper: AuthProvider });
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  it("marks the current page link with aria-current", () => {
    pathname.current = "/favorites";
    render(<SiteHeader />, { wrapper: AuthProvider });
    const nav = screen.getByRole("navigation", { name: "Main" });

    expect(
      within(nav).getByRole("link", { name: "My Favorites" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(nav).getByRole("link", { name: "About us" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("shows Register and Log in when logged out, and hides My Pantry", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.queryByRole("link", { name: "My Pantry" }),
    ).not.toBeInTheDocument();
  });

  it("shows My Pantry and Log out when logged in", async () => {
    localStorage.setItem(
      "flavorcraft-user",
      JSON.stringify({ name: "test_user", email: "test@stud.noroff.no" }),
    );
    renderHeader();

    expect(
      await screen.findByRole("link", { name: "My Pantry" }),
    ).toHaveAttribute("href", "/pantry");
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Log in" }),
    ).not.toBeInTheDocument();
  });

  it("opens and closes the mobile menu", () => {
    renderHeader();
    const hamburger = screen.getByRole("button", { name: "Open menu" });

    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(hamburger);

    expect(hamburger).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("dialog", { name: "Menu" });
    expect(
      within(menu).getByRole("link", { name: "My Favorites" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
