import { useId, type ComponentProps } from "react";

interface FieldProps extends Omit<ComponentProps<"input">, "className" | "id"> {
  label: string;
  error?: string;
}

/** Campo de texto con su etiqueta y, si hace falta, qué corregir. */
export function Field({ label, error, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-12 w-full rounded-xl border border-crema/50 bg-noche px-3.5 text-lg placeholder:text-crema/65 aria-invalid:border-2 aria-invalid:border-crema"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}
