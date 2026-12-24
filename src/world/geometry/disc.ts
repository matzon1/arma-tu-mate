import { BufferAttribute, BufferGeometry } from "three";

/**
 * Disco hecho de anillos: el punto 0 es el centro, y cada anillo tiene `sectors` puntos.
 * `sizes` dice cuántos números lleva cada atributo por punto.
 */
export function discGeometry(rings: number, sectors: number, sizes: Record<string, number>) {
  const geometry = new BufferGeometry();
  const count = 1 + rings * sectors;
  for (const [name, size] of Object.entries(sizes))
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(count * size), size));
  const index: number[] = [];
  for (let ring = 0; ring < rings; ring++) {
    const outer = 1 + ring * sectors;
    const inner = outer - sectors;
    for (let s = 0; s < sectors; s++) {
      const next = (s + 1) % sectors;
      if (ring === 0) index.push(0, outer + next, outer + s);
      else index.push(inner + s, outer + next, outer + s, inner + s, inner + next, outer + next);
    }
  }
  geometry.setIndex(index);
  return geometry;
}
