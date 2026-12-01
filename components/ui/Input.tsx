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
        className="rounded-[5px] bg-white p-2 md:p-4"
      />
    </div>
  );
}

export default Input;
