export default function ChevronLeftIcon({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`h-3.5 w-2 shrink-0 ${className}`}
      viewBox="0 0 8 14"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 1 1 7l6 6" />
    </svg>
  );
}
