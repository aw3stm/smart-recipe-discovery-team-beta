export default function CommentIcon({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`size-6 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.8 14.75L2 22l5.25-1.2A10 10 0 1 0 12 2Z" />
    </svg>
  );
}
