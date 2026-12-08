// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ContactForm from "./ContactForm";

describe("Contact form", () => {
  it("has a visible label for every field", () => {
    render(<ContactForm />);

    expect(screen.getByLabelText("Full Name")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Subject")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Your message").tagName).toBe("TEXTAREA");
  });

  it("keeps what the visitor types in every field", () => {
    render(<ContactForm />);
    const entries = {
      "Full Name": "Kari",
      Email: "kari@example.com",
      Subject: "Feedback",
      "Your message": "Love the recipes!",
    };

    for (const [label, value] of Object.entries(entries)) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }

    for (const [label, value] of Object.entries(entries)) {
      expect(screen.getByLabelText(label)).toHaveValue(value);
    }
  });

  it("does not submit the form natively, so input never lands in the URL", () => {
    render(<ContactForm />);
    const form = screen
      .getByRole("button", { name: "Send message" })
      .closest("form")!;

    const notCancelled = fireEvent.submit(form);

    expect(notCancelled).toBe(false);
  });

  it("has a send button", () => {
    render(<ContactForm />);

    expect(
      screen.getByRole("button", { name: "Send message" }),
    ).toHaveAttribute("type", "submit");
  });
});
