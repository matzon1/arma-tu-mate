"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, type RefObject } from "react";
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3, type Group } from "three";
import { createCord } from "../geometry/cord";
import { CORD_EXIT } from "../layout";

/** El cable de la pava. Acompaña a la base cuando se corre y no se mueve con la jarra. */
export function Cord({ from }: { from: RefObject<Group | null> }) {
  const cord = useMemo(() => {
    const { tube, shade, lay } = createCord();
    const cable = new Mesh(tube, new MeshStandardMaterial({ color: "#1b1c1e", roughness: 0.55 }));
    const shadow = new Mesh(
      shade,
      new MeshBasicMaterial({
        vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }),
    );
    shadow.renderOrder = -6;
    for (const mesh of [cable, shadow]) mesh.raycast = () => {};
    return { cable, shadow, lay, last: new Vector3(0, -1, 0) };
  }, []);

  useFrame(() => {
    const base = from.current?.position;
    if (!base || base.distanceTo(cord.last) < 2e-4) return;
    cord.last.copy(base);
    cord.lay([base.x, base.y, base.z], CORD_EXIT);
  });

  return (
    <>
      <primitive object={cord.shadow} />
      <primitive object={cord.cable} />
    </>
  );
}
