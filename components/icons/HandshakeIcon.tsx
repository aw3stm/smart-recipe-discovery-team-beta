export default function HandshakeIcon({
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
      <path d="M1 6h4v9H1zM19 6h4v9h-4z" />
      <path d="M6 7h3l2-1h3l4 2v6l-1 1-4-4-2 1-1-1-1 1 4 4-1 1-1-1-1 1-1-1-1 1-3-3H6Z" />
    </svg>
  );
}
