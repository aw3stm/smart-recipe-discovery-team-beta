export default function LightbulbIcon({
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
      <path d="M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2Z" />
      <path d="M9 19h6v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-2Z" />
    </svg>
  );
}
