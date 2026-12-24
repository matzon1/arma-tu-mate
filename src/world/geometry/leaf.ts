import { BufferGeometry, Float32BufferAttribute } from "three";

/** Lo que hay en un puñado de yerba. */
export type BitShape = "hoja" | "astilla" | "esquirla" | "palo" | "polvo";

type Outline = readonly (readonly [x: number, z: number])[];

const OUTLINES: Record<"hoja" | "astilla" | "esquirla", Outline> = {
  // Pedazo de hoja rota, con los bordes desparejos.
  hoja: [[1, 0.1], [0.62, 0.5], [0.1, 0.46], [-0.3, 0.68], [-0.95, 0.2], [-0.72, -0.12], [-0.8, -0.5], [0.1, -0.62], [0.42, -0.34], [0.8, -0.38]],
  // Tira finita, cortada a lo largo.
  astilla: [[1, 0.02], [0.5, 0.2], [-0.35, 0.24], [-1, 0.08], [-0.85, -0.12], [-0.1, -0.16], [0.6, -0.2]],
  esquirla: [[1, -0.2], [0.25, 0.75], [-0.7, 0.55], [-0.9, -0.35], [0.05, -0.8]],
};

/** Lámina con espesor, doblada por la nervadura y apenas combada a lo largo. */
function flake(outline: Outline, fold: number, bow: number, thick: number) {
  const top = (x: number, z: number) => Math.abs(z) * fold + bow * (1 - x * x) + z * x * 0.12;
  const points: number[] = [];
  const triangle = (...corners: [number, number, number][]) => corners.forEach((c) => points.push(...c));
  outline.forEach(([x, z], i) => {
    const [nx, nz] = outline[(i + 1) % outline.length];
    const a: [number, number, number] = [x / 2, top(x, z) / 2, z / 2];
    const b: [number, number, number] = [nx / 2, top(nx, nz) / 2, nz / 2];
    const low = ([px, py, pz]: [number, number, number]): [number, number, number] => [px * 0.96, py - thick, pz * 0.96];
    triangle([0, bow / 2, 0], b, a);
    triangle([0, bow / 2 - thick, 0], low(a), low(b));
    triangle(a, b, low(b));
    triangle(a, low(b), low(a));
  });
  return build(points);
}

/** Palito quebrado: un caño de pocas caras, torcido, con las puntas cortadas en bisel. */
function stick() {
  const SIDES = 7;
  const rings = [[-0.5, 0, 0.06], [-0.18, 0.05, 0.02], [0.2, 0.03, -0.05], [0.5, -0.06, 0.03]] as const;
  const at = (ring: number, side: number): [number, number, number] => {
    const [x, y, z] = rings[ring];
    const angle = (side / SIDES) * Math.PI * 2;
    const bevel = ring === 0 || ring === rings.length - 1 ? Math.cos(angle) * 0.03 : 0;
    // El alto y el ancho se escalan aparte: acá el radio es 0,5.
    return [x + bevel, Math.sin(angle) * 0.5 + y, Math.cos(angle) * 0.5 + z];
  };
  const points: number[] = [];
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let side = 0; side < SIDES; side++) {
      const [a, b, c, d] = [at(ring, side), at(ring, side + 1), at(ring + 1, side), at(ring + 1, side + 1)];
      points.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
  for (const [ring, order] of [[0, 1], [rings.length - 1, -1]] as const)
    for (let side = 0; side < SIDES; side++) {
      const [x, y, z] = rings[ring];
      const [a, b] = order === 1 ? [side + 1, side] : [side, side + 1];
      points.push(x, y, z, ...at(ring, a), ...at(ring, b));
    }
  return build(points);
}

/** Grano de polvo: una piedrita de ocho caras. */
function grain() {
  const [r, l, u, d, f, b] = [[0.5, 0, 0.08], [-0.46, 0.05, 0], [0, 0.4, 0], [0.06, -0.38, 0], [0, 0.04, 0.5], [-0.05, 0, -0.44]];
  const faces = [[r, u, f], [f, u, l], [l, u, b], [b, u, r], [f, d, r], [l, d, f], [b, d, l], [r, d, b]];
  return build(faces.flat(2));
}

function build(points: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const MAKERS: Record<BitShape, () => BufferGeometry> = {
  hoja: () => flake(OUTLINES.hoja, 0.34, 0.1, 0.035),
  astilla: () => flake(OUTLINES.astilla, 0.5, 0.22, 0.03),
  esquirla: () => flake(OUTLINES.esquirla, 0.22, -0.12, 0.05),
  palo: stick,
  polvo: grain,
};
export const bitGeometry = (shape: BitShape) => MAKERS[shape]();
