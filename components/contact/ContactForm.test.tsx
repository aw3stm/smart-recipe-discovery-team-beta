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

  it("tells the visitor which fields are required when sent empty", () => {
    render(<ContactForm />);

    submit();

    expect(screen.getByLabelText("Full Name")).toHaveAccessibleDescription(
      "Please enter your name",
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Please enter your email",
    );
    expect(screen.getByLabelText("Subject")).toHaveAccessibleDescription(
      "Please enter a subject",
    );
    expect(screen.getByLabelText("Your message")).toHaveAccessibleDescription(
      "Please write a message",
    );
    expect(screen.getByLabelText("Your message")).toBeInvalid();
  });

  it("asks for a valid email address", () => {
    render(<ContactForm />);

    type("Email", "kari@example");
    submit();

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Please enter a valid email address",
    );
  });

  it("clears a field's error as soon as the visitor fixes it", () => {
    render(<ContactForm />);
    submit();

    type("Full Name", "Kari");

    expect(screen.getByLabelText("Full Name")).toBeValid();
    expect(
      screen.queryByText("Please enter your name"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Please enter your email")).toBeInTheDocument();
  });

  it("shows no errors when every field is filled in correctly", () => {
    render(<ContactForm />);

    fillInEveryField();
    submit();

    expect(screen.queryByText(/^Please /)).not.toBeInTheDocument();
  });

  it("thanks the visitor and clears the form after a valid send", () => {
    render(<ContactForm />);

    fillInEveryField();
    submit();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Thanks for your message! We'll get back to you soon.",
    );
    for (const label of ["Full Name", "Email", "Subject", "Your message"]) {
      expect(screen.getByLabelText(label)).toHaveValue("");
    }
  });

  it("shows no thank-you when the form has errors", () => {
    render(<ContactForm />);

    submit();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("hides the thank-you once the visitor starts a new message", () => {
    render(<ContactForm />);
    fillInEveryField();
    submit();

    type("Full Name", "Ola");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("does not accept whitespace as an answer", () => {
    render(<ContactForm />);

    type("Full Name", "   ");
    submit();

    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
  });
});

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillInEveryField() {
  type("Full Name", "Kari");
  type("Email", "kari@example.com");
  type("Subject", "Feedback");
  type("Your message", "Love the recipes!");
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
}
