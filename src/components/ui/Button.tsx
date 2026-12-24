import type { ComponentProps } from "react";
import { buttonStyles, type ButtonVariant } from "./buttonStyles";

interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  variant?: ButtonVariant;
}

export function Button({ variant, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles(variant)} {...props} />;
}
