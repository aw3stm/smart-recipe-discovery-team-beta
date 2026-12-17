import type { InputProps } from "@/types/InputProps";

function Input({
  id,
  type,
  name,
  label,
  placeholder,
  required,
  autoComplete,
  value,
  onChange,
  error,
  step,
  className = "",
}: InputProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id}>{label}</label>

      <input
        id={id}
        type={type}
        name={name}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        step={step}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`rounded-[5px] bg-white p-2 inset-shadow-[0_2px_4px_rgba(0,0,0,0.20)] md:p-4 ${className}`}
      />

      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;
