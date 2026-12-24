import {
  BufferGeometry,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { fillGeometry } from "../geometry/build";
import { lumps } from "../geometry/lumps";
import { seeded } from "../geometry/random";
import { levels } from "../geometry/vessels";
import { wettable, type Photo, type WetUniforms, type YerbaLook } from "../materials/yerba";
import type { Contents } from "./contents";
import { createFlakes, placeFlakes } from "./flakes";
import { glassSide } from "./glassSide";
import { createPool } from "./pool";
import { shapeSurface, surfaceGeometry } from "./surface";
import { terrainOf, type Bed, type Terrain } from "./terrain";

const FRESH_WET = new Color("#8a8d58");
const WASHED_WET = new Color("#8d7f5c");
/** Por debajo de esto, no hay nada que mostrar. */
const TRACE = 0.004;

export interface Photos {
  yerba: Photo;
  /** La misma yerba, puesta a la escala del costado del vaso. */
  side: Photo;
  foam: Photo;
  bubbles: Photo;
}

export type Parts = ReturnType<typeof createParts>;

/** Todo lo que se dibuja adentro del mate. Se crea una vez, y después `layOut` lo acomoda. */
export function createParts(look: YerbaLook, juice: boolean, photos: Photos) {
  const random = seeded(77);
  const wet: WetUniforms = {
    uWet: { value: FRESH_WET.clone() },
    uSoak: { value: 0 },
    uReach: { value: 0 },
    uJuiceFill: { value: new Vector3(-1, 0, 1) },
  };
  const yerbaMaterial = (photo: Partial<Photo>, roughness: number) =>
    wettable(new MeshStandardMaterial({ ...photo, roughness }), wet, juice);

  const surface = new Mesh(surfaceGeometry(), yerbaMaterial(photos.yerba, 0.96));
  const flakes = createFlakes(look, random, yerbaMaterial({}, 0.9));
  const yerbaSide = new Mesh(new BufferGeometry(), yerbaMaterial(photos.side, 0.9));
  const liquidSide = new Mesh(
    new BufferGeometry(),
    new MeshPhysicalMaterial({ color: juice ? "#e39a35" : "#8f8c33", roughness: 0.25 }),
  );
  const pool = createPool(juice, photos.foam, photos.bubbles, random);
  // Al tocar responde `HitArea`: las burbujas escondidas ocuparían una esfera enorme.
  for (const mesh of [surface, pool.surface, pool.bubbles, yerbaSide, liquidSide]) mesh.raycast = () => {};
  return { wet, surface, flakes, pool, yerbaSide, liquidSide };
}

/** Acomoda todo según lo que hay en el mate. `isMoved`: cambió la yerba y no solo el agua. */
export function layOut(parts: Parts, bed: Bed, c: Contents, isMoved: boolean) {
  const { surface, flakes } = parts;
  const terrain = terrainOf(bed, c);
  const hasYerba = c.yerba > TRACE;
  soak(parts, bed, terrain, c);
  surface.visible = flakes.group.visible = hasYerba;
  if (hasYerba && isMoved) {
    shapeSurface(surface.geometry, terrain, bed.look.tile);
    placeFlakes(flakes, surface, terrain, bed.hill, c);
  }
  layLiquid(parts, bed, terrain, c);
  if (bed.spec.isClear) layGlassSides(parts, bed, terrain, hasYerba, isMoved);
}

/** Moja la yerba hasta donde llegó el agua; con montañita, arriba queda seca. */
function soak({ wet }: Parts, { spec, hill }: Bed, { level, liquidY }: Terrain, c: Contents) {
  const fullY = levels(spec, { ...c, liquid: 1 }).liquid;
  const isWashed = c.wear > 0 || hill === null;
  wet.uWet.value.copy(FRESH_WET).lerp(WASHED_WET, c.wear);
  wet.uSoak.value = Math.max(Math.min(1, c.liquid * 5), Math.min(1, c.wear * 14));
  wet.uReach.value = (isWashed ? Math.max(liquidY, fullY) : liquidY) + 0.0012;
  wet.uJuiceFill.value.set(c.liquid > TRACE ? c.liquid : -1, spec.floorY, level);
}

function layLiquid({ pool }: Parts, { hill }: Bed, terrain: Terrain, c: Contents) {
  const { level, liquidY, wallAt, heightAt, lightAt } = terrain;
  // En el vaso, por debajo de la yerba no se dibuja: ahí ya la tiñe el material.
  const isUnder = hill === null && liquidY < level - 0.004;
  pool.surface.visible = pool.bubbles.visible = c.liquid > TRACE && !isUnder;
  if (!pool.surface.visible) return;
  pool.lay({
    radius: Math.max(wallAt(liquidY), 0.001),
    y: liquidY,
    groundAt: (x, z) => (c.yerba > TRACE ? heightAt(x, z, lumps(x, z)) : -1),
    lightAt: (x, z) => lightAt(x, liquidY, z, 0),
    lumpAt: lumps,
    straw: { x: c.strawX, z: c.strawZ, dig: c.dig },
    froth: c.froth * (1 - c.wear * 0.85),
    wear: c.wear,
  });
}

/** En vidrio, la yerba y el líquido se ven también de costado. */
function layGlassSides(parts: Parts, { spec }: Bed, terrain: Terrain, hasYerba: boolean, isMoved: boolean) {
  const { yerbaSide, liquidSide, pool } = parts;
  const { level, liquidY } = terrain;
  // Si entre la yerba y el líquido queda un hueco, ahí se ve el líquido.
  const hollow = level - 0.001;
  yerbaSide.visible = hasYerba;
  liquidSide.visible = pool.surface.visible && liquidY > hollow + 0.001;
  if (hasYerba && isMoved) {
    yerbaSide.geometry.dispose();
    yerbaSide.geometry = glassSide(spec, terrain);
  }
  if (liquidSide.visible) {
    liquidSide.geometry.dispose();
    liquidSide.geometry = fillGeometry(spec.inner, hollow, liquidY - 0.0003, 0.0014);
  }
}
