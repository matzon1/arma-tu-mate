import { MathUtils } from "three";
import { seeded } from "./random";

const { lerp, smoothstep } = MathUtils;

/** Puntos por lado del ruido ya calculado. */
const GRID = 128;
/** Metros que cubre antes de repetirse. */
const SIZE = 0.05;
/** Capas de montoncitos, de grandes a chicos: cuántos entran por lado y cuánto pesan. */
const LAYERS = [
  [8, 0.5],
  [16, 0.32],
  [32, 0.24],
  [64, 0.14],
] as const;

const field = createField();

function createField() {
  const random = seeded(5);
  const out = new Float32Array(GRID * GRID);
  for (const [cells, weight] of LAYERS) {
    const knots = Array.from({ length: cells * cells }, () => random() * 2 - 1);
    const at = (i: number, j: number) => knots[(j % cells) * cells + (i % cells)];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const u = (x / GRID) * cells;
        const v = (y / GRID) * cells;
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const s = smoothstep(u - i, 0, 1);
        const t = smoothstep(v - j, 0, 1);
        const front = lerp(at(i, j), at(i + 1, j), s);
        const back = lerp(at(i, j + 1), at(i + 1, j + 1), s);
        out[y * GRID + x] += weight * lerp(front, back, t);
      }
    }
  }
  return out;
}

/** Ruido suave para el relieve de montoncitos, de -1 a 1 más o menos. */
export function lumps(x: number, z: number) {
  const u = ((x / SIZE + 4) % 1) * GRID;
  const v = ((z / SIZE + 4) % 1) * GRID;
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [s, t] = [u - i, v - j];
  const [near, far] = [(j % GRID) * GRID, ((j + 1) % GRID) * GRID];
  const [left, right] = [i % GRID, (i + 1) % GRID];
  const front = field[near + left] * (1 - s) + field[near + right] * s;
  const back = field[far + left] * (1 - s) + field[far + right] * s;
  return front * (1 - t) + back * t;
}
