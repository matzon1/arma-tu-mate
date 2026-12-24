"use client";

import { useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import type { Object3D } from "three";
import { useGame } from "@/game/store";
import type { Target } from "@/game/types";

/** Lo que está marcado ahora. Lo lee `Silhouette` en cada cuadro. */
export const outlined = new Set<Object3D>();

/**
 * Marca un objeto con una silueta cuando el mouse pasa por encima, o por encima
 * de su nombre en la lista. Devuelve lo que hay que ponerle al objeto.
 */
export function useSilhouette(
  target: Target,
  parts: readonly RefObject<Object3D | null>[],
  enabled: boolean,
  cursor: "pointer" | "grab" = "pointer",
) {
  const isPointed = useGame((s) => s.pointed === target);
  const isBusy = useGame((s) => s.held !== null);
  const isMarked = enabled && isPointed && !isBusy;
  useCursor(enabled && isPointed, cursor);

  useEffect(() => {
    if (!isMarked) return;
    const objects = parts.map((part) => part.current).filter((object) => object !== null);
    for (const object of objects) outlined.add(object);
    return () => {
      for (const object of objects) outlined.delete(object);
    };
    // `parts` se arma en cada render, pero las referencias son siempre las mismas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMarked]);

  return {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      // El dedo no "pasa por encima": toca.
      if (!enabled || event.nativeEvent.pointerType === "touch") return;
      event.stopPropagation();
      useGame.getState().point(target);
    },
    onPointerOut: () => useGame.getState().unpoint(target),
  };
}
