export const MAX_COMMENT_LENGTH = 280;

export function validateComment(text: string): string | null {
  const trimmedText = text.trim();

  if (!trimmedText) {
    return "Comment cannot be empty.";
  }

  if (trimmedText.length > MAX_COMMENT_LENGTH) {
    return `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`;
  }

  return null;
}
