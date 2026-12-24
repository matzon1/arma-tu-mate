"use client";

import { useLoader, useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { EquirectangularReflectionMapping } from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";

/**
 * Toda la luz de lo que se mueve: una foto de 360° de la cocina, sacada en Blender
 * desde la mesa. Por eso el acero refleja la ventana, la madera y la pared de verdad.
 */
export function Lighting() {
  const surroundings = useLoader(EXRLoader, "/luz/entorno.exr");
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    surroundings.mapping = EquirectangularReflectionMapping;
    surroundings.needsUpdate = true;
    scene.environment = surroundings;
    return () => {
      scene.environment = null;
    };
  }, [scene, surroundings]);
  return null;
}
