"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useGame } from "@/game/store";
import { turntables, type Turntable as Table } from "@/game/turntable";

const current = () => turntables[useGame.getState().subject];

const KEYS: Record<string, () => void> = {
  ArrowUp: () => current().nod(1),
  ArrowDown: () => current().nod(-1),
};

/** Con un mate de cerca, arrastrar en cualquier parte de la escena gira lo que se está mirando. */
export function Turntable() {
  const canvas = useThree((state) => state.gl.domElement);
  const mateId = useGame((s) => (s.station === "mate" ? s.mateId : null));

  useEffect(() => {
    if (!mateId) return;
    const tables = Object.values(turntables);
    for (const table of tables) {
      table.reset();
      // Arranca girando un poquito: se entiende solo que se puede mover.
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) table.push(1);
    }

    let finger: { id: number; x: number; y: number } | null = null;
    let held: Table | null = null;
    const hold = (table: Table | null) => {
      if (table === held) return;
      held?.release();
      table?.grab();
      held = table;
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || finger) return;
      finger = { id: event.pointerId, x: event.clientX, y: event.clientY };
      hold(current());
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== finger?.id) return;
      // Si el dedo cayó sobre la bombilla, recién ahora se sabe que es ella la que gira.
      hold(current());
      held?.drag(event.clientX - finger.x, event.clientY - finger.y);
      finger = { id: finger.id, x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== finger?.id) return;
      finger = null;
      hold(null);
    };
    const key = (event: KeyboardEvent) => {
      // En las opciones, las flechas ya sirven para elegir.
      if (!(event.target instanceof HTMLInputElement)) KEYS[event.key]?.();
    };

    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
      hold(null);
    };
  }, [canvas, mateId]);

  useFrame((_, delta) => {
    // Gira solo lo que se está mirando; lo otro espera su turno.
    current().advance(Math.min(delta, 0.1));
  });
  return null;
}
