import { describe, expect, it } from "vitest";
import { MAX_COMMENT_LENGTH, validateComment } from "./comment-validation";

describe("Comment validation", () => {
  it.each(["", " ", "\n\t"])("rejects empty comment %j", (text) => {
    expect(validateComment(text)).toBe("Comment cannot be empty.");
  });

  it("accepts a normal comment", () => {
    expect(validateComment("Great recipe!")).toBeNull();
  });

  it("accepts exactly 280 characters", () => {
    expect(validateComment("a".repeat(280))).toBeNull();
  });

  it("rejects 281 characters", () => {
    expect(validateComment("a".repeat(281))).toBe(
      "Comment cannot exceed 280 characters.",
    );
  });

  it("validates length after trimming whitespace", () => {
    expect(validateComment(`  ${"a".repeat(280)}  `)).toBeNull();
  });

  it("rejects oversized comments after trimming", () => {
    expect(validateComment(`  ${"a".repeat(281)}  `)).toBe(
      "Comment cannot exceed 280 characters.",
    );
  });

  it("defines the API character limit", () => {
    expect(MAX_COMMENT_LENGTH).toBe(280);
  });
});
