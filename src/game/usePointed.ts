"use client";

import { useGame } from "./store";
import type { Target } from "./types";

/** Un enlace que marca su objeto en la escena, y que se marca cuando el mouse pasa por el objeto. */
export function usePointed() {
  const pointed = useGame((s) => s.pointed);
  return (target: Target) => ({
    "data-pointed": pointed === target || undefined,
    onMouseEnter: () => useGame.getState().point(target),
    onMouseLeave: () => useGame.getState().unpoint(target),
  });
}
