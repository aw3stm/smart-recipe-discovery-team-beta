export default function UsersIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`size-4 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="9" cy="6" r="4" />
      <circle cx="19" cy="7" r="3" />
      <path d="M1 21v-3a8 8 0 0 1 16 0v3H1Z" />
      <path d="M19 21v-3a10 10 0 0 0-2-6h1a6 6 0 0 1 6 6v3h-5Z" />
    </svg>
  );
}
