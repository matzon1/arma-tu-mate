"use client";

import type { ReactNode, Ref } from "react";
import type { Group } from "three";
import type { MateId } from "@/domain/catalog";
import { levels, VESSELS } from "../geometry/vessels";
import { SEATS } from "../straws";
import { Model, type ModelName } from "./Model";

/** Cada mate lleva la suya: solo el uruguayo usa la camionera. */
const BY_MATE: Record<MateId, ModelName> = {
  argentino: "bombilla-tradicional",
  camionero: "bombilla-camionera",
  terere: "bombilla-terere",
};

export const Bombilla = ({ mateId }: { mateId: MateId }) => <Model name={BY_MATE[mateId]} />;

/** El lugar de la bombilla adentro del mate: clavada en la yerba y recostada contra el borde. */
export function StrawSeat({ mateId, ref, children }: { mateId: MateId; ref?: Ref<Group>; children?: ReactNode }) {
  const { x, z, turn, lean, model } = SEATS[mateId];
  const { yerba } = levels(VESSELS[mateId], { yerba: 1, liquid: 0, mound: 0 });
  return (
    <group position={[x, yerba, z]} rotation={[0, turn, lean]}>
      <group ref={ref} position={model}>
        {children}
      </group>
    </group>
  );
}
