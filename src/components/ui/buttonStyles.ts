export type ButtonVariant = "primary" | "secondary" | "quiet";

const BASE =
  "pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-xl px-5 py-2 text-center text-lg leading-tight font-bold transition-[background-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-crema text-noche hover:bg-white",
  secondary: "bg-crema/15 text-crema hover:bg-crema/25",
  quiet: "px-3 text-base font-normal text-crema underline decoration-crema/40 underline-offset-4 hover:decoration-crema",
};

export const buttonStyles = (variant: ButtonVariant = "primary") => `${BASE} ${VARIANTS[variant]}`;
