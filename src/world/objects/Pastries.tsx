"use client";

import { useRef } from "react";
import type { Group } from "three";
import { PASTRIES } from "../layout";
import { Model } from "./Model";
import { TableShadow } from "./TableShadow";

/** Un plato con medialunas, para acompañar. */
export function Pastries() {
  const root = useRef<Group>(null);
  return (
    <>
      <group ref={root} position={PASTRIES}>
        <Model name="medialunas" rotation-y={0.35} />
      </group>
      <TableShadow name="medialunas" of={root} />
    </>
  );
}
