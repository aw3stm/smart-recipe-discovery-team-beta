// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Badge from "./Badge";

describe("Badge", () => {
  it("renders a category badge as a non-interactive span", () => {
    render(<Badge variant="category" label="Dinner" />);

    const badge = screen.getByText("Dinner");

    expect(badge.tagName).toBe("SPAN");
    expect(badge).not.toHaveAttribute("tabindex");
    expect(badge.querySelector("svg")).not.toBeInTheDocument();
  });

  it("applies the category variant styling", () => {
    render(<Badge variant="category" label="Dinner" />);

    expect(screen.getByText("Dinner")).toHaveClass(
      "rounded-r-full",
      "bg-primary",
      "text-foreground",
    );
  });

  it.each([
    { icon: "clock", label: "20-30 min", context: "Time:" },
    { icon: "users", label: "4-5 pers", context: "Servings:" },
    { icon: "chef-hat", label: "Easy", context: "Difficulty:" },
  ] as const)(
    "renders the $icon meta badge with accessible context",
    ({ icon, label, context }) => {
      render(<Badge variant="meta" icon={icon} label={label} />);

      const badge = screen.getByText(label);
      const svg = badge.querySelector("svg");

      expect(badge.tagName).toBe("SPAN");
      expect(badge).not.toHaveAttribute("tabindex");
      expect(badge).toHaveTextContent(`${context} ${label}`);

      expect(screen.getByText(context)).toHaveClass("sr-only");

      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("fill", "currentColor");
      expect(svg).toHaveAttribute("aria-hidden", "true");
    },
  );

  it("applies the meta variant styling", () => {
    render(<Badge variant="meta" icon="clock" label="30 min" />);

    expect(screen.getByText("30 min")).toHaveClass(
      "rounded-full",
      "bg-secondary",
      "text-text",
    );
  });

  it.each(["category", "meta"] as const)(
    "applies shared design system styling to the %s variant",
    (variant) => {
      render(
        variant === "category" ? (
          <Badge variant="category" label="Dinner" />
        ) : (
          <Badge variant="meta" icon="clock" label="Dinner" />
        ),
      );

      expect(screen.getByText("Dinner")).toHaveClass(
        "p-1",
        "text-sm",
        "leading-5",
        "font-normal",
      );
    },
  );

  it("applies category badge styling in the card layout", () => {
    render(<Badge variant="category" label="Dinner" layout="card" />);

    const badge = screen.getByText("Dinner");

    expect(badge).toHaveClass(
      "gap-1.5",
      "whitespace-nowrap",
      "py-2",
      "pr-5",
      "pl-4",
      "text-base",
      "leading-6",
      "font-semibold",
      "rounded-r-full",
      "bg-primary",
      "text-foreground",
    );

    expect(badge).not.toHaveClass("p-1");
    expect(badge).not.toHaveClass("font-normal");
  });

  it("applies metadata badge styling in the card layout", () => {
    render(<Badge variant="meta" icon="clock" label="30 min" layout="card" />);

    const badge = screen.getByText("30 min");

    expect(badge).toHaveClass(
      "gap-1.5",
      "whitespace-nowrap",
      "px-3",
      "py-2",
      "text-sm",
      "leading-5",
      "rounded-full",
      "bg-secondary",
      "text-text",
    );

    expect(badge).not.toHaveClass("p-1");
    expect(badge).not.toHaveClass("font-normal");
  });
});
