import { BufferAttribute } from "three";
import { fillGeometry } from "../geometry/build";
import { lumps } from "../geometry/lumps";
import type { VesselSpec } from "../geometry/vessels";
import type { Terrain } from "./terrain";

/** Cuántas veces entra la foto alrededor del vaso, y lo que miden esas mismas puestas a lo alto: así no se estira. */
export const SIDE_TURNS = 2;
const SIDE_TILE = 0.265;
/** Luz pareja: contra el vidrio llega de todos lados. */
const SIDE_LIGHT = 0.85;

/** La yerba contra el vidrio: sigue el mismo relieve que por arriba, con la textura a escala. */
export function glassSide({ inner, floorY }: VesselSpec, { level, radius, wallAt, reliefAt }: Terrain) {
  const geometry = fillGeometry(inner, floorY, level, 0.0005);
  const { position, uv } = geometry.attributes;
  const state = new BufferAttribute(new Float32Array(position.count * 2), 2);
  for (let i = 0; i < position.count; i++) {
    state.setY(i, SIDE_LIGHT);
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const far = Math.hypot(x, z);
    if (far < 1e-6) {
      // La tapa se hunde: arriba ya está la superficie de verdad.
      if (y > floorY) position.setY(i, floorY + 0.002);
      continue;
    }
    const [cos, sin] = [x / far, z / far];
    const [u, v] = [cos * radius, sin * radius];
    const top = reliefAt(u, v, lumps(u, v));
    const height = floorY + ((y - floorY) * (top - floorY)) / (level - floorY);
    const r = Math.max(wallAt(height) - 0.0006, 0);
    position.setXYZ(i, cos * r, height, sin * r);
  }
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / SIDE_TILE);
  geometry.setAttribute("state", state);
  return geometry;
}
