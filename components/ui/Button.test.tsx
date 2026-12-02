// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button, buttonStyles } from "./Button";

describe("Button", () => {
  it("renders the button text", () => {
    render(<Button>Log in</Button>);
    expect(screen.getByRole("button", { name: "Log in" })).toBeInTheDocument();
  });

  it("defaults to type='button'", () => {
    render(<Button>Log in</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });

  it("can be used as a submit button", () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("calls onClick when clicked", () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Add comment</Button>);

    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", () => {
    const handleClick = vi.fn();
    render(
      <Button onClick={handleClick} disabled>
        Add comment
      </Button>,
    );

    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("gives icon buttons an accessible name from aria-label", () => {
    render(
      <Button variant="icon" aria-label="Save to favourites">
        ♥
      </Button>,
    );
    expect(
      screen.getByRole("button", { name: "Save to favourites" }),
    ).toBeInTheDocument();
  });

  it("can receive keyboard focus", () => {
    render(<Button>Log in</Button>);
    const button = screen.getByRole("button");

    button.focus();
    expect(button).toHaveFocus();
  });

  it("applies the secondary variant styles", () => {
    render(<Button variant="secondary">Secondary</Button>);
    expect(screen.getByRole("button")).toHaveClass(
      "border-primary",
      "text-primary",
    );
  });
});

describe("buttonStyles", () => {
  it("returns primary styles by default", () => {
    expect(buttonStyles()).toContain("bg-primary");
  });
});
