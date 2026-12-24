import { seeded } from "./geometry/random";

/** Zona de la mesa donde puede haber charco, en metros. Queda adentro de la tapa. */
export const AREA = { x: -0.72, z: -0.27, cell: 0.004, cols: 256, rows: 160 } as const;

const { cols, rows, cell } = AREA;
/** Milímetros que aguanta el agua quieta antes de correrse a la madera de al lado. */
const HOLD = 1.35;
/** Un mililitro, en milímetros de alto sobre una sola celda. */
const ML = 1e-6 / (cell * cell) / 1e-3;
const STRAIGHT = [1, -1, cols, -cols];
const DIAGONAL = [cols + 1, cols - 1, -cols + 1, -cols - 1];

/** Madera despareja: el agua avanza más fácil por unos lados que por otros. */
const hold = (() => {
  const random = seeded(31);
  const out = new Float32Array(cols * rows).fill(HOLD);
  for (let k = 0; k < 260; k++) {
    const [cx, cz] = [random() * cols, random() * rows];
    const radius = 4 + random() * 15;
    const bump = (random() - 0.5) * 0.9;
    for (let j = Math.max(0, Math.floor(cz - radius)); j < Math.min(rows, cz + radius); j++) {
      for (let i = Math.max(0, Math.floor(cx - radius)); i < Math.min(cols, cx + radius); i++) {
        const near = 1 - Math.hypot(i - cx, j - cz) / radius;
        if (near > 0) out[j * cols + i] += bump * near * near;
      }
    }
  }
  return out.map((value) => Math.max(0.7, value));
})();

/** Ninguna celda mojada. */
const DRY_BOX = () => ({ left: cols as number, right: 0, top: rows as number, bottom: 0 });

/** Agua derramada: una grilla de alturas que se desparrama sola. */
export class Puddle {
  /** Alto del agua en cada celda, en milímetros. */
  readonly height = new Float32Array(cols * rows);
  private readonly next = new Float32Array(cols * rows);
  /** Celdas mojadas: columnas y filas, extremos incluidos. */
  private box = DRY_BOX();
  private turn = 0;

  get isDry() {
    return this.box.left > this.box.right;
  }

  /** Mililitros que hay en la mesa. */
  get volume() {
    return this.height.reduce((sum, value) => sum + value, 0) / ML;
  }

  add(x: number, z: number, ml: number, radius: number) {
    const cx = (x - AREA.x) / cell;
    const cz = (z - AREA.z) / cell;
    const reach = Math.max(radius / cell, 0.8);
    const spots: number[] = [];
    for (let j = Math.floor(cz - reach); j <= Math.ceil(cz + reach); j++) {
      for (let i = Math.floor(cx - reach); i <= Math.ceil(cx + reach); i++) {
        if (i < 1 || j < 1 || i >= cols - 1 || j >= rows - 1) continue;
        if (Math.hypot(i - cx, j - cz) <= reach) spots.push(j * cols + i);
      }
    }
    for (const spot of spots) {
      this.height[spot] += (ml * ML) / spots.length;
      this.include(spot % cols, Math.floor(spot / cols));
    }
  }

  /** Un paso de desparrame. Devuelve si algo se movió. */
  flow() {
    if (this.isDry) return false;
    const { height, next, box } = this;
    const { left, right, top, bottom } = box;
    for (let j = top - 1; j <= bottom + 1; j++)
      next.set(height.subarray(j * cols + left - 1, j * cols + right + 2), j * cols + left - 1);
    // Alternar derecho y en diagonal evita que el charco salga con forma de rombo.
    const around = this.turn++ % 2 ? DIAGONAL : STRAIGHT;
    let moved = 0;
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const at = j * cols + i;
        const spare = height[at] - hold[at];
        if (spare <= 0.01) continue;
        for (const step of around) {
          const drop = height[at] - height[at + step];
          if (drop <= 0) continue;
          const amount = Math.min(drop * 0.22, spare * 0.24);
          next[at] -= amount;
          next[at + step] += amount;
          moved += amount;
          this.include((at + step) % cols, Math.floor((at + step) / cols));
        }
      }
    }
    for (let j = top - 1; j <= bottom + 1; j++)
      height.set(next.subarray(j * cols + left - 1, j * cols + right + 2), j * cols + left - 1);
    return moved > 0.05;
  }

  /** Se va secando; al final queda la mesa limpia. */
  dry(keep: number) {
    let most = 0;
    for (let i = 0; i < this.height.length; i++) {
      this.height[i] *= keep;
      if (this.height[i] > most) most = this.height[i];
    }
    if (most > 0.15) return;
    this.height.fill(0);
    this.box = DRY_BOX();
  }

  /** El borde de la zona queda siempre seco, así ningún paso se sale de la grilla. */
  private include(i: number, j: number) {
    const { box } = this;
    box.left = Math.max(1, Math.min(box.left, i));
    box.right = Math.min(cols - 2, Math.max(box.right, i));
    box.top = Math.max(1, Math.min(box.top, j));
    box.bottom = Math.min(rows - 2, Math.max(box.bottom, j));
  }
}
