"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, type PerspectiveCamera } from "three";
import { useGame } from "@/game/store";
import type { HeldAction } from "@/game/types";

/** Píxeles que hay que bajar el dedo para volcar del todo. */
const FULL_TILT_PX = 170;
/** Para los costados hay un margen: el pulso no alcanza para errarle al mate. */
const STEADY_PX = 26;

/**
 * Agarrar un objeto de la mesa. Al cebar, bajar el dedo inclina más el termo
 * y subirlo lo endereza; para los costados, lo corre del mate y el agua cae en la mesa.
 */
export function useGrab(action: HeldAction | null) {
  const release = useRef<(() => void) | null>(null);

  useEffect(() => () => release.current?.(), []);

  if (!action) return {};

  return {
    onPointerDown: (event: ThreeEvent<PointerEvent>) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      const game = useGame.getState();
      game.press(action);
      const { pointerId, clientX, clientY } = event.nativeEvent;
      const height = (event.nativeEvent.target as HTMLElement).clientHeight;
      const { fov } = event.camera as PerspectiveCamera;
      const metersPerPx = (2 * event.distance * Math.tan(MathUtils.degToRad(fov / 2))) / height;
      const startTilt = useGame.getState().tilt;

      const move = (e: PointerEvent) => {
        if (e.pointerId !== pointerId || action !== "cebar") return;
        const { setTilt, setAim } = useGame.getState();
        setTilt(startTilt + (e.clientY - clientY) / FULL_TILT_PX);
        const sideways = e.clientX - clientX;
        setAim(Math.sign(sideways) * Math.max(0, Math.abs(sideways) - STEADY_PX) * metersPerPx);
      };
      const end = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        release.current?.();
      };
      release.current = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        release.current = null;
        useGame.getState().release();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    },
  };
}
