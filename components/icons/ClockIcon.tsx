export default function ClockIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`size-4 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-1 5h2v5.5l4 3-1.2 1.6L11 12.5V6Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
