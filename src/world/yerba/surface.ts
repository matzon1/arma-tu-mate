import type { BufferGeometry } from "three";
import { discGeometry } from "../geometry/disc";
import { lumps } from "../geometry/lumps";
import type { Terrain } from "./terrain";

export const RINGS = 54;
export const SECTORS = 160;

/** `state` lleva la altura a la que se moja y la luz que recibe cada punto. */
export const surfaceGeometry = () =>
  discGeometry(RINGS, SECTORS, { position: 3, normal: 3, uv: 2, state: 2 });

/** Le da a la superficie el relieve de la yerba. */
export function shapeSurface(geometry: BufferGeometry, terrain: Terrain, tile: number) {
  const { radius, wallAt, heightAt, lightAt, wetLine } = terrain;
  const { position, uv, state } = geometry.attributes;
  const place = (i: number, x: number, z: number, y: number, lump: number) => {
    position.setXYZ(i, x, y, z);
    uv.setXY(i, x / tile, z / tile);
    state.setXY(i, wetLine(x, y, z), lightAt(x, y, z, lump));
  };
  const middle = lumps(0, 0);
  place(0, 0, 0, heightAt(0, 0, middle), middle);
  for (let ring = 0; ring < RINGS; ring++) {
    const share = (ring + 1) / RINGS;
    for (let s = 0; s < SECTORS; s++) {
      const angle = (s / SECTORS) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const [x, z] = [cos * share * radius, sin * share * radius];
      const lump = lumps(x, z);
      const y = heightAt(x, z, lump);
      const r = share * Math.max(wallAt(y), 0.001);
      place(1 + ring * SECTORS + s, cos * r, sin * r, y, lump);
    }
  }
  position.needsUpdate = uv.needsUpdate = state.needsUpdate = true;
  tiltNormals(geometry);
  geometry.computeBoundingSphere();
}

/**
 * Hacia dónde mira cada punto, según los vecinos de su anillo y de su radio. Con esta grilla
 * alcanza, y cuesta mucho menos que `computeVertexNormals`, que recorre todos los triángulos.
 */
function tiltNormals({ attributes: { position, normal } }: BufferGeometry) {
  const p = position.array;
  const n = normal.array;
  const write = (i: number, inner: number, outer: number, before: number, after: number) => {
    const [ax, ay, az] = [p[outer] - p[inner], p[outer + 1] - p[inner + 1], p[outer + 2] - p[inner + 2]];
    const [bx, by, bz] = [p[after] - p[before], p[after + 1] - p[before + 1], p[after + 2] - p[before + 2]];
    const [x, y, z] = [by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax];
    const length = Math.hypot(x, y, z) || 1;
    n[i] = x / length;
    n[i + 1] = y / length;
    n[i + 2] = z / length;
  };
  const at = (ring: number, s: number) => (ring < 0 ? 0 : 3 * (1 + ring * SECTORS + (s % SECTORS)));
  const quarter = SECTORS / 4;
  write(0, at(0, quarter * 2), at(0, 0), at(0, quarter * 3), at(0, quarter));
  for (let ring = 0; ring < RINGS; ring++) {
    const outside = Math.min(RINGS - 1, ring + 1);
    for (let s = 0; s < SECTORS; s++)
      write(at(ring, s), at(ring - 1, s), at(outside, s), at(ring, s + SECTORS - 1), at(ring, s + 1));
  }
  normal.needsUpdate = true;
}
