// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CommentForm from "./CommentForm";

describe("CommentForm", () => {
  it("renders a labelled textarea and submit button", () => {
    render(<CommentForm onSubmit={vi.fn()} />);

    expect(screen.getByRole("textbox", { name: "Your comment" })).toBeTruthy();

    expect(screen.getByRole("button", { name: "Add comment" })).toBeTruthy();
  });

  it.each(["", " ", "\n\t"])("rejects empty comment %j", (text) => {
    const onSubmit = vi.fn();

    render(<CommentForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: text },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Comment cannot be empty.")).toBeTruthy();
  });

  it("submits trimmed text and clears the textarea on success", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<CommentForm onSubmit={onSubmit} />);

    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;

    fireEvent.change(textarea, {
      target: { value: "  Great recipe!  " },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("Great recipe!");
      expect(textarea.value).toBe("");
    });

    expect(screen.getByText("Comment added successfully.")).toBeTruthy();
  });

  it("preserves the comment and displays feedback when submission fails", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Request failed"));

    render(<CommentForm onSubmit={onSubmit} />);

    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;

    fireEvent.change(textarea, {
      target: { value: "Great recipe!" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Unable to add comment. Please try again.",
    );

    expect(textarea.value).toBe("Great recipe!");
  });

  it("shows a loading state and prevents duplicate submissions", async () => {
    let finish: () => void = () => {};

    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );

    render(<CommentForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Great recipe!" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    const button = screen.getByRole("button", {
      name: "Adding comment...",
    });

    expect(button.hasAttribute("disabled")).toBe(true);

    fireEvent.click(button);

    expect(onSubmit).toHaveBeenCalledTimes(1);

    finish();

    await waitFor(() => {
      expect(
        screen
          .getByRole("button", { name: "Add comment" })
          .hasAttribute("disabled"),
      ).toBe(false);
    });
  });
});
