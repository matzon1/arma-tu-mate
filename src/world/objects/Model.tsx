"use client";

import { useGLTF } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import { useMemo, useState } from "react";
import { Mesh, type Object3D } from "three";

export type ModelName =
  // Modelados en Blender (carpeta `blender/`)
  | "bombilla-camionera"
  | "bombilla-terere"
  | "bombilla-tradicional"
  | "jarra"
  | "mate-argentino"
  | "mate-camionero"
  | "medialunas"
  | "menta"
  | "naranja"
  | "pava"
  | "termo"
  // Escaneado (Poly Haven, CC0)
  | "wall_clock";

export const modelUrl = (name: ModelName) => `/models/${name}.glb`;

type ModelProps = Omit<ThreeElements["primitive"], "object"> & { name: ModelName };

function useCopy(name: ModelName) {
  const { scene } = useGLTF(modelUrl(name));
  return useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      for (const map of [child.material.map, child.material.normalMap, child.material.roughnessMap]) {
        if (map) map.anisotropy = 16;
      }
    });
    return copy;
  }, [scene]);
}

export function Model({ name, ...props }: ModelProps) {
  return <primitive object={useCopy(name)} {...props} />;
}

/** Piezas con nombre de un modelo, para moverlas por separado. */
export function useParts<Part extends string>(name: ModelName, parts: readonly Part[]) {
  const model = useCopy(name);
  const [found] = useState(() => {
    const entries = parts.map((part) => {
      const object = model.getObjectByName(part);
      if (!object) throw new Error(`Falta la pieza ${part} en ${name}`);
      return [part, object] as const;
    });
    return Object.fromEntries(entries) as Record<Part, Object3D>;
  });
  return found;
}
