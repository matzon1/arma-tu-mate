import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from "three";

type Point = readonly [number, number, number];

const RADIUS = 0.0031;
/** De dónde sale en la base de la pava: atrás y a la izquierda, así se lo ve. */
const PLUG = { out: 0.079, height: 0.0085, way: [-0.88, -0.475] as const };
const STEPS = 90;
const SIDES = 10;
/** Medio ancho de la sombra que deja apoyado. */
const SHADE = 0.0085;

/**
 * El cable, de la base de la pava al borde de la mesa: sale derecho, se apoya, hace una curva
 * floja y cae por atrás. `base` es el centro de la pava y `exit`, por dónde cae.
 */
export function cordCurve(base: Point, exit: Point) {
  const [x, table, z] = base;
  const y = table + RADIUS;
  const [endX, , endZ] = exit;
  const [wayX, wayZ] = PLUG.way;
  const along = (far: number, height: number) => new Vector3(x + wayX * far, height, z + wayZ * far);
  const start = along(PLUG.out + 0.05, y);
  // Lo que sobra de largo se acomoda en una onda, más abierta cuanto más lejos está el borde.
  const far = endZ - start.z;
  const sway = 0.12 * Math.abs(far);
  const at = (t: number, side: number) =>
    new Vector3(start.x + (endX - start.x) * t + side, y, start.z + far * t);
  return new CatmullRomCurve3([
    along(PLUG.out - 0.004, table + PLUG.height),
    along(PLUG.out + 0.012, table + PLUG.height - 0.0012),
    start,
    at(0.3, -sway),
    at(0.62, sway * 0.55),
    new Vector3(endX, y + 0.0004, endZ + 0.012),
    new Vector3(endX, y - 0.004, endZ - 0.006),
    new Vector3(endX + 0.004, table - 0.06, endZ - 0.014),
    new Vector3(endX + 0.02, table - 0.3, endZ - 0.03),
  ], false, "centripetal");
}

/** Mallas del cable y de su sombra, que se vuelven a acomodar cuando se mueve la pava. */
export function createCord() {
  const tube = new BufferGeometry();
  const rings = (STEPS + 1) * SIDES;
  tube.setAttribute("position", new BufferAttribute(new Float32Array(rings * 3), 3));
  tube.setAttribute("normal", new BufferAttribute(new Float32Array(rings * 3), 3));
  const skin: number[] = [];
  for (let i = 0; i < STEPS; i++)
    for (let j = 0; j < SIDES; j++) {
      const [a, b, c, d] = [i * SIDES + j, i * SIDES + ((j + 1) % SIDES), (i + 1) * SIDES + j, (i + 1) * SIDES + ((j + 1) % SIDES)];
      skin.push(a, b, c, b, d, c);
    }
  tube.setIndex(skin);

  /** Tira de tres hileras: oscura en el medio y nada en los bordes. */
  const shade = new BufferGeometry();
  shade.setAttribute("position", new BufferAttribute(new Float32Array((STEPS + 1) * 9), 3));
  shade.setAttribute("color", new BufferAttribute(new Float32Array((STEPS + 1) * 12), 4));
  const strip: number[] = [];
  for (let i = 0; i < STEPS; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j;
      strip.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  shade.setIndex(strip);

  const [p, tangent, side, up] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  function lay(base: Point, exit: Point) {
    const curve = cordCurve(base, exit);
    const table = base[1];
    for (let i = 0; i <= STEPS; i++) {
      curve.getPointAt(i / STEPS, p);
      curve.getTangentAt(i / STEPS, tangent);
      side.set(tangent.z, 0, -tangent.x);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(tangent, side).normalize();
      for (let j = 0; j < SIDES; j++) {
        const angle = (j / SIDES) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const [nx, ny, nz] = [side.x * c + up.x * s, side.y * c + up.y * s, side.z * c + up.z * s];
        tube.attributes.normal.setXYZ(i * SIDES + j, nx, ny, nz);
        tube.attributes.position.setXYZ(i * SIDES + j, p.x + nx * RADIUS, p.y + ny * RADIUS, p.z + nz * RADIUS);
      }
      // Solo hay sombra donde apoya.
      const lift = Math.abs(p.y - table - RADIUS);
      const dark = p.z > exit[2] + 0.004 ? 0.62 * Math.max(0, 1 - lift / 0.007) : 0;
      for (const j of [-1, 0, 1]) {
        const k = i * 3 + j + 1;
        // La luz entra por la izquierda y la sombra se corre apenas hacia el otro lado.
        shade.attributes.position.setXYZ(k, p.x + side.x * j * SHADE + 0.0016, table + 0.0008, p.z + side.z * j * SHADE + 0.0004);
        shade.attributes.color.setXYZW(k, 0.1, 0.055, 0.03, j === 0 ? dark : 0);
      }
    }
    for (const { attributes } of [tube, shade])
      for (const attribute of Object.values(attributes)) attribute.needsUpdate = true;
    tube.computeBoundingSphere();
    shade.computeBoundingSphere();
  }
  return { tube, shade, lay };
}
