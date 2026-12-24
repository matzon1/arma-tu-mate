import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface PackSize {
  width: number;
  height: number;
  depth: number;
}

/** Radio de los cantos del papel, arriba y a los costados. */
const EDGE = 0.0046;
/** Orden de las caras de `BoxGeometry`. */
const TOP = 2;

/** Junta vértices contra los cantos, que es donde el papel se dobla. */
const spread = (t: number) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.7);

const wave = (x: number, y: number, z: number) =>
  Math.sin(x * 71 + y * 23) * Math.sin(y * 57 - z * 41 + 1.3) +
  0.5 * Math.sin(x * 143 - y * 97 + z * 60);

/** Ladrillo de papel lleno, apoyado en el origen. Las normales siguen de una cara a la otra. */
function brick({ width, height, depth }: PackSize, seed: number) {
  const half = new Vector3(width / 2, height / 2, depth / 2);
  const geometry = new BoxGeometry(2, 2, 2, COLUMNS, 56, 18);
  const { position, uv } = geometry.attributes;
  const n = new Vector3();
  const core = new Vector3();
  const out = new Vector3();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(position, i).set(spread(n.x), spread(n.y), spread(n.z));
    uv.setXY(i, (spread(uv.getX(i) * 2 - 1) + 1) / 2, (spread(uv.getY(i) * 2 - 1) + 1) / 2);
    const [x, y, z] = [n.x * half.x, n.y * half.y, n.z * half.z];
    core.set(
      clamp(x, half.x - EDGE),
      clamp(y, half.y - EDGE),
      clamp(z, half.z - EDGE),
    );
    out.set(x, y, z).sub(core).normalize();

    // Lleno de yerba: panza adelante y atrás, y los costados apenas hundidos por el fuelle.
    const face = Math.abs(out.z) * (1 - n.x ** 2) * (1 - n.y ** 4) * 0.0024;
    const gusset = Math.abs(out.x) * (1 - n.z ** 2) * (1 - n.y ** 4) * 0.0011;
    // Donde se dobló para cerrarlo, arriba y abajo, quedan más arrugas.
    const crumple = 0.00026 + 0.0007 * Math.abs(n.y) ** 5;
    const relief = face - gusset + wave(x + seed, y, z) * crumple;
    // Arriba se angosta un poco: el papel está plegado hacia adentro.
    const taper = 1 - 0.014 * Math.max(0, n.y) ** 6;
    position.setXYZ(
      i,
      (core.x + out.x * EDGE) * taper + out.x * relief,
      core.y + out.y * EDGE + out.y * relief * 0.5 + half.y,
      (core.z + out.z * EDGE) * taper + out.z * relief,
    );
  }
  smoothNormals(geometry);
  return geometry;
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

/** Normales compartidas por posición: las caras de la caja no se cortan en los cantos. */
function smoothNormals(geometry: BufferGeometry) {
  geometry.computeVertexNormals();
  const { position, normal } = geometry.attributes;
  const sums = new Map<string, Vector3>();
  const keys: string[] = [];
  const at = new Vector3();
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    const key = `${Math.round(at.x * 2e5)},${Math.round(at.y * 2e5)},${Math.round(at.z * 2e5)}`;
    keys.push(key);
    const sum = sums.get(key) ?? new Vector3();
    sums.set(key, sum.add(at.fromBufferAttribute(normal, i)));
  }
  for (const sum of sums.values()) sum.normalize();
  keys.forEach((key, i) => normal.setXYZ(i, ...sums.get(key)!.toArray()));
}

const COLUMNS = 34;
/**
 * Dónde termina el doblez: a la izquierda la tapa queda plegada como vino, y a la derecha
 * se abre la esquina por donde cae la yerba. Cae justo en una columna de vértices.
 */
export const foldEnd = ({ width }: PackSize) => (spread((2 * 19) / COLUMNS - 1) * width) / 2;

/** Los triángulos de la tapa que quedan de un lado del doblez. */
function halfOf(top: BufferGeometry, isKept: (x: number) => boolean) {
  const index = Array.from(top.index!.array);
  const { position } = top.attributes;
  const part = top.clone();
  const kept: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const triangle = index.slice(i, i + 3);
    if (isKept(triangle.reduce((sum, vertex) => sum + position.getX(vertex), 0) / 3)) kept.push(...triangle);
  }
  part.setIndex(kept);
  return part;
}

/** Una o varias caras de la caja, con sus grupos de material. */
function facesOf(geometry: BufferGeometry, keep: (face: number) => boolean) {
  const index = Array.from(geometry.index!.array);
  const part = geometry.clone();
  part.clearGroups();
  const kept: number[] = [];
  geometry.groups.forEach(({ start, count }, face) => {
    if (!keep(face)) return;
    part.addGroup(kept.length, count, face);
    for (let i = start; i < start + count; i++) kept.push(index[i]);
  });
  part.setIndex(kept);
  return part;
}

/** El pliegue de arriba: una solapa a lo largo y la oreja doblada de la punta. */
function folds({ width, height, depth }: PackSize, side: -1 | 1, end: number) {
  const [from, to] = side < 0 ? [-width * 0.465, end] : [end, width * 0.465];
  const flap = new BoxGeometry(to - from, 0.0014, depth * 0.34, 14, 1, 6);
  flap.translate((from + to) / 2, 0, 0);
  const { position } = flap.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    position.setXYZ(i, x, y + wave(x, 0.3, z) * 0.00025, z);
  }
  flap.computeVertexNormals();
  flap.translate(0, height + 0.0009, depth * 0.06);
  const ear = (() => {
    const [outer, inner, wide] = [side * width * 0.482, side * width * 0.3, depth * 0.43];
    const y = height + 0.0006;
    const ear = new BufferGeometry();
    ear.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([
          outer, y, -wide, outer, y, wide, inner, y + 0.0012, 0,
        ]),
        3,
      ),
    );
    ear.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0.5, 1]), 2));
    ear.setIndex(side > 0 ? [0, 2, 1] : [0, 1, 2]);
    ear.computeVertexNormals();
    return ear;
  })();
  return mergeGeometries([flap, ear])!;
}

/** Paquete en tres piezas: el cuerpo sin tapa, el doblez que nunca se abre y la esquina que sí. */
export function packGeometry(size: PackSize, seed: number) {
  const whole = brick(size, seed);
  const top = facesOf(whole, (face) => face === TOP);
  top.clearGroups();
  const end = foldEnd(size);
  return {
    body: facesOf(whole, (face) => face !== TOP),
    fold: mergeGeometries([halfOf(top, (x) => x < end), folds(size, -1, end)])!,
    corner: mergeGeometries([halfOf(top, (x) => x > end), folds(size, 1, end)])!,
  };
}

const AROUND = 112;
const UP = 12;
/** Las primeras filas van para adentro: son la cara interna del papel. */
const INSIDE = 3;

/**
 * La esquina abierta, con el papel estirado en pico hacia la derecha.
 * `open` va de 0, con los bordes doblados hacia adentro, a 1.
 */
export function mouthGeometry() {
  const geometry = new BufferGeometry();
  const count = (AROUND + 1) * (UP + 1);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2));
  const index: number[] = [];
  for (let j = 0; j < UP; j++) {
    for (let i = 0; i < AROUND; i++) {
      const a = j * (AROUND + 1) + i;
      const b = a + AROUND + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
      geometry.attributes.uv.setXY(a, i / AROUND, j / UP);
    }
  }
  geometry.setIndex(index);
  return geometry;
}

/** Punta del pico: por ahí cae la yerba. Coordenadas del paquete. */
export function spoutTip({ width, height }: PackSize, target: Vector3) {
  return target.set(width / 2 + 0.012, height + 0.0235, 0);
}

export function layOutMouth(geometry: BufferGeometry, size: PackSize, open: number) {
  const { width, height, depth } = size;
  const { position } = geometry.attributes;
  const end = foldEnd(size);
  const [X, Z] = [(width / 2 - 0.0022 - end) / 2, depth / 2 - 0.0022];
  const middle = end + X;
  const base = height - 0.0012;
  for (let i = 0; i <= AROUND; i++) {
    // Contorno de la esquina abierta, con los cantos apenas redondeados.
    const angle = (i / AROUND) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const reach = (Math.abs(cos) ** 9 + Math.abs(sin) ** 9) ** (-1 / 9);
    const [bx, bz] = [middle + cos * reach * X, sin * reach * Z];

    /** 0 contra el doblez, 1 en la punta del pico. */
    const along = Math.min(1, Math.max(0, (bx - end) / (2 * X)));
    const toSpout = smooth(along);
    // El doblez del pico va por el medio del costado: es la canaleta por donde resbala.
    const crease = along > 0.95 ? (1 - Math.abs(bz) / Z) ** 1.15 : 0;
    const tear = (0.0007 * Math.sin(i * 1.9) + 0.0005 * Math.sin(i * 4.3 + 1)) * toSpout;
    const tall = 0.0032 + 0.0168 * toSpout + 0.0047 * crease + tear;
    // Contra el doblez las dos caras siguen pegadas; se separan recién hacia la esquina.
    const gap = 0.1 + 0.78 * smooth(along / 0.62) - 0.3 * smooth((along - 0.6) / 0.4);
    const [ox, oz] = [bx + 0.0022 * toSpout + 0.012 * crease, bz * gap];
    // Cerrada, los bordes quedan acostados sobre la yerba.
    const [cx, cz] = [middle + (bx - middle) * 0.62, bz * 0.5];
    const [tx, tz] = [cx + (ox - cx) * open, cz + (oz - cz) * open];
    const ty = 0.0015 + (tall - 0.0015) * open;

    for (let j = 0; j <= UP; j++) {
      const k = j * (AROUND + 1) + i;
      if (j < INSIDE) {
        const down = 1 - j / INSIDE;
        position.setXYZ(k, middle + (bx - middle) * 0.985, base - down * 0.034, bz * 0.985);
        continue;
      }
      const t = (j - INSIDE) / (UP - INSIDE);
      // El papel sale parejo de la pared y se abre recién más arriba.
      const lean = t * t * (1.35 - 0.35 * t);
      const ripple = wave(bx * 3 + 0.1, t * 0.05, bz * 3) * 0.0004 * t;
      position.setXYZ(
        k,
        bx + (tx - bx) * lean + ripple,
        base + ty * (t + 0.22 * Math.sin(t * Math.PI) * open),
        bz + (tz - bz) * lean + ripple,
      );
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
