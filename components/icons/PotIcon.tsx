export default function PotIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`size-8 shrink-0 ${className}`}
      viewBox="0 0 31 26"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3.8097 11.6667V21C3.8097 23.2092 5.69656 25 8.02425 25H22.0728C24.4005 25 26.2873 23.2092 26.2873 21V11.6667M1 11.6667H29.097M3.8097 6.33333H26.2873M9.4291 6.33333V5C9.4291 2.7908 11.316 1 13.6437 1H16.4534C18.7811 1 20.6679 2.7908 20.6679 5V6.33333"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="currentColor"
      />
    </svg>
  );
}
