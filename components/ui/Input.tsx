import type { InputProps } from "@/types/InputProp";

function Input({ id, type, name, label, placeholder, required }: InputProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        name={name}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

export default Input;
