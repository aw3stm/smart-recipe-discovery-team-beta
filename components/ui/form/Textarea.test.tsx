// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Textarea from "./Textarea";

describe("Textarea", () => {
  it("renders an accessible labelled textarea", () => {
    render(<Textarea id="comment" label="Your comment" />);

    expect(
      screen.getByRole("textbox", { name: "Your comment" }),
    ).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("supports required and disabled attributes", () => {
    render(<Textarea id="comment" label="Your comment" required disabled />);

    const textarea = screen.getByRole("textbox");

    expect(textarea.hasAttribute("required")).toBe(true);
    expect(textarea.hasAttribute("disabled")).toBe(true);
  });

  it("associates validation errors with the textarea", () => {
    render(
      <Textarea
        id="comment"
        label="Your comment"
        error="Comment cannot be empty."
      />,
    );

    const textarea = screen.getByRole("textbox");

    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(textarea.getAttribute("aria-describedby")).toBe("comment-error");
    expect(screen.getByText("Comment cannot be empty.").id).toBe(
      "comment-error",
    );
  });

  it("supports change events", () => {
    const onChange = vi.fn();

    render(<Textarea id="comment" label="Your comment" onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Great recipe!" },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
