// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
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

  it("keeps the send button disabled until the page's JavaScript is ready", () => {
    const page = serverRendered();

    expect(
      within(page).getByRole("button", { name: "Send message" }),
    ).toBeDisabled();
  });

  it("never sends the fields as a GET request, even without JavaScript", () => {
    const form = serverRendered().querySelector("form")!;

    expect(form.method).toBe("post");
  });

  it("tells visitors without JavaScript that it is needed to send", () => {
    const noscript = serverRendered().querySelector("noscript")!;

    expect(noscript.textContent).toContain(
      "JavaScript is required to send a message.",
    );
  });

  it("styles the no-JavaScript note with the global small-text and error tokens", () => {
    const noscript = serverRendered().querySelector("noscript")!;

    expect(noscript.innerHTML).toContain(
      'class="rounded-[5px] bg-error-bg p-2 text-small text-error-text"',
    );
  });

  it("shows the no-JavaScript note above the first field", () => {
    const page = serverRendered();
    const noscript = page.querySelector("noscript")!;
    const firstField = page.querySelector("#contact-name")!;

    expect(
      noscript.compareDocumentPosition(firstField) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("greys out every field until the page's JavaScript is ready", () => {
    const fieldset = serverRendered().querySelector("fieldset")!;

    expect(fieldset).toBeDisabled();
    expect(fieldset.className).toContain("disabled:opacity-50");
    for (const id of [
      "contact-name",
      "contact-email",
      "contact-subject",
      "contact-message",
    ]) {
      expect(fieldset.querySelector(`#${id}`)).not.toBeNull();
    }
  });

  it("lets the visitor type once the page's JavaScript is ready", () => {
    render(<ContactForm />);

    for (const label of ["Full Name", "Email", "Subject", "Your message"]) {
      expect(screen.getByLabelText(label)).toBeEnabled();
    }
  });

  it("enables the send button once the page's JavaScript is ready", () => {
    render(<ContactForm />);

    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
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

  it("styles the message error with the global small-text and error tokens", () => {
    render(<ContactForm />);
    submit();

    const error = screen.getByText("Please write a message");

    expect(error).toHaveClass("text-small", "text-error");
    expect(error.className).not.toMatch(/\btext-sm\b|\btext-red-/);
  });
});

function serverRendered() {
  const page = document.createElement("div");
  page.innerHTML = renderToString(<ContactForm />);
  return page;
}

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
