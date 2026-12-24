"use client";

import { useId, type ReactNode } from "react";

interface Choice<T extends string | number> {
  value: T;
  label: string;
  hint?: string;
}

interface ChoiceGroupProps<T extends string | number> {
  legend: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Lo que va al lado sin ser una opción, como un atajo a otra pantalla. */
  children?: ReactNode;
}

/** Opciones excluyentes: son radios nativos, así que andan con las flechas. */
export function ChoiceGroup<T extends string | number>({
  legend,
  choices,
  value,
  onChange,
  disabled,
  children,
}: ChoiceGroupProps<T>) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="pointer-events-auto w-full disabled:opacity-60">
      <legend className="sr-only">{legend}</legend>
      <div className="flex gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center rounded-xl bg-crema/12 px-2 py-1.5 text-center transition-colors hover:bg-crema/22 has-checked:bg-crema has-checked:text-noche has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-crema"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
            />
            <span className="text-lg leading-tight font-bold">{choice.label}</span>
            {choice.hint && <span className="text-sm leading-tight">{choice.hint}</span>}
          </label>
        ))}
        {children}
      </div>
    </fieldset>
  );
}
