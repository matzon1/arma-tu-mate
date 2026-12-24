"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group } from "three";
import { levels, VESSELS } from "../geometry/vessels";
import { Model } from "./Model";
import { IceCube } from "./Vaso";

const DRY = levels(VESSELS.terere, { yerba: 1, liquid: 0, mound: 0 }).yerba;

/** Lo que lleva el tereré armado: hielo y menta sobre la yerba, y la naranja en el borde. */
export function Chill({ liquid }: { liquid: () => number }) {
  const floating = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!floating.current) return;
    // Si el vaso se pasa de jugo, el hielo flota.
    const juice = levels(VESSELS.terere, { yerba: 1, liquid: liquid(), mound: 0 }).liquid;
    const { position } = floating.current;
    position.y = MathUtils.damp(position.y, MathUtils.clamp(juice - DRY, 0, 0.03), 8, Math.min(delta, 0.1));
  });

  return (
    <>
      <group ref={floating}>
        <group position-y={DRY + 0.0045}>
          <IceCube position={[-0.021, 0, 0.008]} rotation={[0.3, 0.5, 0.2]} />
          <IceCube position={[-0.0085, 0.001, 0.0225]} rotation={[-0.2, 1.1, 0.35]} />
          <IceCube position={[0.004, 0.002, -0.016]} rotation={[0.4, 0.2, -0.3]} />
          <Model name="menta" position={[-0.014, 0.015, 0.004]} rotation={[0.1, 0.4, 0.25]} />
        </group>
      </group>
      {/* La rodaja va calzada en el borde, con un corte hasta el medio. */}
      <group rotation-y={2.62}>
        <Model name="naranja" position={[0.0395, 0.1235, 0]} rotation={[Math.PI / 2, 0, 0.12]} scale={0.88} />
      </group>
    </>
  );
}
