export default function ChefHatIcon({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`size-4 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 17v-4a5 5 0 1 1 1.5-9 5.5 5.5 0 0 1 9 0A5 5 0 1 1 18 13v4H6Z" />
      <rect x="6" y="19" width="12" height="3" rx="1" />
    </svg>
  );
}
