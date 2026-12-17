// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import type { RecipeComment } from "@/types/RecipeComment";
import CommentList from "./CommentList";

const comment: RecipeComment = {
  id: "comment-1",
  recipeId: "00000000-0000-4000-8000-000000000001",
  text: "This was delicious!",
  created: "2026-12-17T10:00:00.000Z",
  updated: "2026-12-17T10:00:00.000Z",
  author: {
    name: "test_user",
    avatar: {
      url: "https://example.com/avatar.png",
      alt: "User avatar",
    },
  },
};

describe("CommentList", () => {
  it("renders the author, date and comment text", () => {
    render(<CommentList comments={[comment]} />);

    expect(screen.getByText("test_user")).toBeTruthy();
    expect(screen.getByText("17 Dec 2026")).toBeTruthy();
    expect(screen.getByText("This was delicious!")).toBeTruthy();
  });

  it("renders an avatar when available", () => {
    const { container } = render(<CommentList comments={[comment]} />);

    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      comment.author.avatar?.url,
    );
  });

  it("renders comments without an avatar", () => {
    const { container } = render(
      <CommentList
        comments={[
          {
            ...comment,
            author: {
              name: "test_user",
              avatar: null,
            },
          },
        ]}
      />,
    );

    expect(screen.getByText("test_user")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders the required empty state", () => {
    render(<CommentList comments={[]} />);

    expect(
      screen.getByText("No comments yet. Be the first to share a tip!"),
    ).toBeTruthy();
  });

  it("renders comment content as plain text", () => {
    const text = "<strong>Great recipe!</strong>";

    const { container } = render(
      <CommentList comments={[{ ...comment, text }]} />,
    );

    expect(screen.getByText(text)).toBeTruthy();
    expect(container.querySelector("strong")).toBeNull();
  });

  it("renders comments as a semantic list", () => {
    render(
      <CommentList comments={[comment, { ...comment, id: "comment-2" }]} />,
    );

    expect(screen.getByRole("list")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
