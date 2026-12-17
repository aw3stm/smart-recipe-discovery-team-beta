import type { ChangeEvent } from "react";

export interface InputProps {
  id: string;
  type: string;
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  value?: string;
  step?: number | string;
  className?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}
