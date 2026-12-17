import type { TextareaHTMLAttributes } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
  error?: string;
}

export default function Textarea({
  id,
  label,
  error,
  rows = 4,
  className = "",
  "aria-describedby": describedBy,
  ...props
}: TextareaProps) {
  const description = [describedBy, error ? `${id}-error` : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id}>{label}</label>

      <textarea
        {...props}
        id={id}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={description || undefined}
        className={`w-full resize-y rounded-[5px] bg-white p-2 inset-shadow-[0_2px_4px_rgba(0,0,0,0.20)] md:p-4 ${className}`}
      />

      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
