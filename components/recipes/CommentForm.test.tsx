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
    const textarea = screen.getByRole("textbox", {
      name: "Your comment",
    });

    expect(textarea).toHaveAttribute("aria-invalid", "true");

    expect(textarea).toHaveAccessibleDescription("Comment cannot be empty.");

    expect(
      screen.getByText("Comment cannot be empty.", {
        selector: '[aria-live="assertive"]',
      }),
    ).toBeInTheDocument();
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

  it("rejects comments exceeding 280 characters", () => {
    const onSubmit = vi.fn();

    render(<CommentForm onSubmit={onSubmit} />);

    const textarea = screen.getByRole("textbox", {
      name: "Your comment",
    });

    fireEvent.change(textarea, {
      target: { value: "a".repeat(281) },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    expect(onSubmit).not.toHaveBeenCalled();

    expect(textarea).toHaveAttribute("aria-invalid", "true");

    expect(textarea).toHaveAccessibleDescription(
      "Comment cannot exceed 280 characters.",
    );

    expect(
      screen.getByText("Comment cannot exceed 280 characters.", {
        selector: '[aria-live="assertive"]',
      }),
    ).toBeInTheDocument();

    expect(textarea).toHaveValue("a".repeat(281));
  });

  it("accepts exactly 280 characters after trimming", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const text = "a".repeat(280);

    render(<CommentForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Your comment" }), {
      target: { value: `  ${text}  ` },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add comment" }));

    expect(
      await screen.findByText("Comment added successfully."),
    ).toBeInTheDocument();

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(text);

    expect(screen.getByRole("textbox", { name: "Your comment" })).toHaveValue(
      "",
    );
  });

  describe("when editing a comment", () => {
    it("starts with the comment text and save and cancel buttons", () => {
      render(
        <CommentForm
          initialText="Great recipe!"
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      expect(
        screen.getByRole("textbox", { name: "Edit your comment" }),
      ).toHaveValue("Great recipe!");
      expect(
        screen.getByRole("button", { name: "Save comment" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Cancel editing" }),
      ).toBeInTheDocument();
    });

    it("saves trimmed text", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);

      render(
        <CommentForm
          initialText="Great recipe!"
          onSubmit={onSubmit}
          onCancel={vi.fn()}
        />,
      );

      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "  Even better with lemon  " },
      });
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith("Even better with lemon");
      });
    });

    it("cancels without saving", () => {
      const onSubmit = vi.fn();
      const onCancel = vi.fn();

      render(
        <CommentForm
          initialText="Great recipe!"
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Cancel editing" }));

      expect(onCancel).toHaveBeenCalledOnce();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("keeps the text and shows an error when saving fails", async () => {
      render(
        <CommentForm
          initialText="Great recipe!"
          onSubmit={vi.fn().mockRejectedValue(new Error("Failed"))}
          onCancel={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to save comment. Please try again.",
      );
      expect(screen.getByRole("textbox")).toHaveValue("Great recipe!");
    });
  });
});
