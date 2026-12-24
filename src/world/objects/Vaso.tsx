"use client";

import { useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { lathe } from "../geometry/build";
import { clearMaterial } from "../materials/clear";
import { useGlass } from "../materials/glass";

type Vec = [number, number, number];

/** Vaso de vidrio grueso, sin pie. */
export function Vaso() {
  const glass = useGlass();
  const geometry = useMemo(
    () =>
      lathe([
        [0, 0], [0.026, 0.0004], [0.034, 0.006], [0.0415, 0.022], [0.0445, 0.045],
        [0.0452, 0.068], [0.0412, 0.1], [0.0376, 0.118], [0.0368, 0.1192],
        [0.036, 0.118], [0.0395, 0.1], [0.0432, 0.07], [0.0425, 0.045],
        [0.036, 0.02], [0.027, 0.0105], [0, 0.01],
      ]),
    [],
  );
  return <mesh geometry={geometry} material={glass} />;
}

const SIDE = 0.019;
const cube = new RoundedBoxGeometry(SIDE, SIDE * 0.9, SIDE, 6, 0.0042);
const ice = clearMaterial({ color: "#f2fafc", body: 0.15, edge: 0.6, roughness: 0.07 });

export const IceCube = ({ position, rotation }: { position: Vec; rotation: Vec }) => (
  <mesh geometry={cube} material={ice} position={position} rotation={rotation} renderOrder={4} />
);
