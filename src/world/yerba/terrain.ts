import { MathUtils } from "three";
import { lumps } from "../geometry/lumps";
import type { Mound } from "../geometry/mound";
import { levels, pileAt, type VesselSpec } from "../geometry/vessels";
import type { CUTS, YerbaLook } from "../materials/yerba";
import type { Contents } from "./contents";

const { smoothstep } = MathUtils;

/** El mate y lo que no cambia mientras se juega. */
export interface Bed {
  spec: VesselSpec;
  /** Aspecto de la molienda. */
  look: (typeof CUTS)[YerbaLook];
  /** Radio de adentro a cada altura. */
  radiusAt: (y: number) => number;
  /** En el vaso no se arma montañita. */
  hill: Mound | null;
}

export type Terrain = ReturnType<typeof terrainOf>;

/** El hoyo de la bombilla, y el borde de yerba que levanta alrededor. */
function dugAt(distance: number, dig: number) {
  if (dig === 0) return 0;
  const lip = Math.exp(-(((distance - 0.0085) / 0.0032) ** 2));
  const hole = Math.exp(-((distance / 0.005) ** 2));
  return dig * (0.0019 * lip - 0.0022 * hole);
}

/** La yerba servida, en cuentas: a qué altura está cada punto, cuánta luz le llega y si se mojó. */
export function terrainOf({ spec, look, radiusAt, hill }: Bed, c: Contents) {
  const isClear = hill === null;
  hill?.at(c.molding);
  const { yerba: level, liquid: liquidY } = levels(spec, c);
  const radius = Math.max(radiusAt(level) - 0.0004, 0.001);
  const wallAt = (y: number) => radiusAt(Math.min(y, spec.mouthY)) - 0.0006;

  const { strawX, strawZ, dig } = c;
  const strawFar = (x: number, z: number) =>
    Math.sqrt((x - strawX) * (x - strawX) + (z - strawZ) * (z - strawZ));

  const moundAt = (x: number, z: number) => (hill && c.mound > 0 ? c.mound * hill.height(x, z) : 0);
  /** Alto sin contar el hoyo de la bombilla. */
  const reliefAt = (x: number, z: number, lump: number) =>
    level + moundAt(x, z) + pileAt(x, z, radius, c.pile) + lump * look.clump;
  const heightAt = (x: number, z: number, lump: number) =>
    reliefAt(x, z, lump) + dugAt(dig === 0 ? 1 : strawFar(x, z), dig);

  // La luz entra por la boca: cuanto más hondo y más contra la pared, menos llega.
  const mouth = radiusAt(spec.mouthY);
  const lightAt = (x: number, y: number, z: number, lump: number) => {
    const depth = Math.max(spec.mouthY - y, 0);
    const open = isClear ? 1 : (mouth * mouth) / (mouth * mouth + depth * depth * 1.5);
    const share = Math.sqrt(x * x + z * z) / Math.max(wallAt(y), 0.001);
    const wall = 1 - (isClear ? 0.15 : 0.42) * smoothstep(share, 0.72, 1);
    // La ventana está a la izquierda: esa pared le da sombra a la yerba de al lado.
    const side = 1 + (isClear ? 0.1 : 0.34) * (x / mouth) * Math.min(depth / 0.02, 1);
    const straw = dig === 0 ? 1 : 1 - 0.5 * dig * (1 - smoothstep(strawFar(x, z), 0.0045, 0.0125));
    return open * wall * side * straw * (1 + 0.32 * lump);
  };

  /** Altura que decide si un punto está mojado, con el límite apenas irregular. */
  const wetLine = (x: number, y: number, z: number) => y + lumps(x * 0.6, z * 0.6) * 0.002;

  return { level, liquidY, radius, wallAt, reliefAt, heightAt, lightAt, wetLine };
}
