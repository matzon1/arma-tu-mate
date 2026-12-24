"use client";

import type { ThreeEvent } from "@react-three/fiber";

/** Elegir un objeto con un clic. */
export function useChoose(enabled: boolean, onChoose: () => void) {
  return {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      // Si el dedo se movió, fue un arrastre y no un toque.
      if (!enabled || event.delta > 8) return;
      event.stopPropagation();
      onChoose();
    },
  };
}
