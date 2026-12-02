import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";
export type ButtonSize = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold cursor-pointer " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "rounded-lg transition bg-primary text-foreground border-2 border-primary " +
    "hover:bg-primary-dark hover:border-primary-dark hover:shadow-md " +
    "active:scale-95 motion-reduce:active:scale-100",
  secondary:
    "rounded-lg transition-colors bg-foreground text-primary border-2 border-primary " +
    "hover:bg-secondary hover:text-primary-dark hover:border-primary-dark",
  ghost: "rounded-lg text-text underline-grow",
  icon: "rounded-full transition-colors bg-foreground text-text shadow-md hover:bg-secondary",
};

const sizes: Record<ButtonSize, string> = {
  sm: "px-2 py-1 text-sm leading-5",
  md: "px-4 py-2 text-base leading-7",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
): string {
  const sizeClass = variant === "icon" ? "size-11 p-0" : sizes[size];
  return `${base} ${variants[variant]} ${sizeClass}`;
}

type NativeButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

type TextButtonProps = NativeButtonProps & {
  variant?: Exclude<ButtonVariant, "icon">;
  size?: ButtonSize;
};

type IconButtonProps = NativeButtonProps & {
  variant: "icon";
  "aria-label": string;
  size?: never;
};

export type ButtonProps = TextButtonProps | IconButtonProps;

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonStyles(variant, size)} ${className}`}
      {...props}
    />
  );
}
