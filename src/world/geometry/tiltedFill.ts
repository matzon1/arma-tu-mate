import { BufferAttribute, BufferGeometry } from "three";
import { innerRadius, type ProfilePoint } from "./vessels";
import { seeded } from "./random";

const SECTORS = 96;
const WALL_RINGS = 26;
const TOP_RINGS = 6;
const SAMPLES = 1400;

/**
 * Líquido adentro de un recipiente redondo. Al volcarlo, la superficie sigue horizontal y la
 * cantidad no cambia: sube de un lado lo que baja del otro. `inner` va del borde al fondo.
 */
export function createTiltedFill(inner: readonly ProfilePoint[], inset: number) {
  const [, mouthY] = inner[0];
  const [, floorY] = inner[inner.length - 1];
  const wall = [...inner].reverse();
  const random = seeded(9);
  // Puntos repartidos parejo adentro: contarlos es medir volumen.
  const samples: [x: number, y: number][] = [];
  const widest = Math.max(...inner.map(([r]) => r));
  while (samples.length < SAMPLES) {
    const [x, z] = [(random() * 2 - 1) * widest, (random() * 2 - 1) * widest];
    const y = floorY + random() * (mouthY - floorY);
    if (Math.hypot(x, z) < innerRadius(inner, y)) samples.push([x, y]);
  }
  const heights = new Float64Array(SAMPLES);

  /** Distancia de la superficie al fondo, medida hacia arriba del mundo. */
  function surfaceAt(level: number, angle: number) {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    if (Math.abs(sin) < 1e-3) return level * cos;
    const below = samples.reduce((count, [, y]) => count + Number(y < level), 0);
    samples.forEach(([x, y], i) => (heights[i] = x * sin + y * cos));
    heights.sort();
    return heights[Math.min(SAMPLES - 1, below)];
  }

  const geometry = new BufferGeometry();
  const count = (WALL_RINGS + TOP_RINGS + 1) * (SECTORS + 1);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2));
  const index: { side: number[]; top: number[] } = { side: [], top: [] };
  for (let row = 0; row < WALL_RINGS + TOP_RINGS; row++) {
    // La pared y la tapa no comparten vértices: entre las dos hay un filo.
    if (row === WALL_RINGS - 1) continue;
    for (let s = 0; s < SECTORS; s++) {
      const [a, b] = [row * (SECTORS + 1) + s, (row + 1) * (SECTORS + 1) + s];
      (row < WALL_RINGS ? index.side : index.top).push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setIndex([...index.side, ...index.top]);
  geometry.addGroup(0, index.side.length, 0);
  geometry.addGroup(index.side.length, index.top.length, 1);

  /** Un punto de la pared: `s` va del centro del fondo, 0, al borde, 1. */
  const along = (s: number) => {
    const at = Math.min(wall.length - 1 - 1e-9, Math.max(0, s) * (wall.length - 1));
    const i = Math.floor(at);
    const [[r0, y0], [r1, y1]] = [wall[i], wall[i + 1]];
    return [Math.max(0, r0 + (r1 - r0) * (at - i) - inset), y0 + (y1 - y0) * (at - i)] as const;
  };

  /** Acomoda la malla y dice dónde quedó el medio de la superficie. */
  function pour(level: number, angle: number) {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const height = surfaceAt(level, angle);
    const { position, uv } = geometry.attributes;
    const edge: [number, number, number][] = [];
    const center = { x: 0, y: 0 };
    for (let s = 0; s <= SECTORS; s++) {
      const theta = (s / SECTORS) * Math.PI * 2;
      const [c, z] = [Math.cos(theta), Math.sin(theta)];
      const over = (t: number) => {
        const [r, y] = along(t);
        return r * c * sin + y * cos - height;
      };
      let [low, high] = [0, 1];
      if (over(1) < 0) low = 1;
      else
        for (let i = 0; i < 16; i++) {
          const middle = (low + high) / 2;
          if (over(middle) < 0) low = middle;
          else high = middle;
        }
      for (let ring = 0; ring < WALL_RINGS; ring++) {
        const [r, y] = along((ring / (WALL_RINGS - 1)) * low);
        const i = ring * (SECTORS + 1) + s;
        position.setXYZ(i, r * c, y, r * z);
        uv.setXY(i, (s / SECTORS) * 2, y / 0.16);
      }
      const [r, y] = along(low);
      edge.push([r * c, y, r * z]);
      if (s < SECTORS) {
        center.x += (r * c) / SECTORS;
        center.y += y / SECTORS;
      }
    }
    edge.forEach(([x, y, z], s) => {
      const theta = (s / SECTORS) * Math.PI * 2;
      for (let ring = 0; ring <= TOP_RINGS; ring++) {
        const t = 1 - ring / TOP_RINGS;
        const i = (WALL_RINGS + ring) * (SECTORS + 1) + s;
        position.setXYZ(i, center.x + (x - center.x) * t, center.y + (y - center.y) * t, z * t);
        uv.setXY(i, 0.5 + (Math.cos(theta) * t) / 2, 0.5 + (Math.sin(theta) * t) / 2);
      }
    });
    position.needsUpdate = uv.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return center;
  }

  return { geometry, pour, surfaceAt };
}
