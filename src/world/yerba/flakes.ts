import { Euler, Group, InstancedBufferAttribute, MathUtils, Quaternion, type Material, type Mesh } from "three";
import { lumps } from "../geometry/lumps";
import type { Mound } from "../geometry/mound";
import type { YerbaLook } from "../materials/yerba";
import { bitCount, createBits, type Bit } from "./bits";
import type { Contents } from "./contents";
import { RINGS, SECTORS } from "./surface";
import type { Terrain } from "./terrain";

const { smoothstep } = MathUtils;
const TAU = Math.PI * 2;
/** Vueltas que da cada hojita, del centro a la pared, mientras se llena el mate. */
const TUMBLES = 3.4;
/** Cuánto gira en cada una, en radianes. */
const TWIRL = 1.6;
/** Cuánto gira cada hojita por metro que se corre. */
const ROLL = 150;

/** Las hojitas y los palitos sueltos que se ven sobre la yerba servida. */
export function createFlakes(look: YerbaLook, random: () => number, material: Material) {
  const group = new Group();
  const layers = createBits(look, bitCount(look), random, material).map(({ mesh, pieces }) => {
    const state = new InstancedBufferAttribute(new Float32Array(pieces.length * 2), 2);
    mesh.geometry.setAttribute("state", state);
    group.add(mesh);
    return { mesh, state, seeds: pieces.map((bit) => createSeed(bit, random)) };
  });
  return { group, layers };
}

export type Flakes = ReturnType<typeof createFlakes>;

/** Lo que hace distinta a cada una: dónde está, cómo cayó y cuánto se corre. */
function createSeed({ scale, isStick }: Bit, random: () => number) {
  const tip = isStick ? 0.22 : 0.75;
  const angle = random() * TAU;
  return {
    scale,
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    sector: Math.round((angle / TAU) * SECTORS) % SECTORS,
    radius: Math.sqrt(random()),
    lift: scale[1] * (isStick ? 0.35 : random() * 0.45),
    // Caen de plano, cada uno con su inclinación.
    turn: new Quaternion().setFromEuler(
      new Euler((random() - 0.5) * tip, random() * TAU, (random() - 0.5) * tip),
    ),
    roll: random() * 2 - 1,
    // Unas se deslizan; otras quedan, y son la yerba que aparece abajo.
    follow: random() < 0.55 ? 0.75 + random() * 0.25 : random() * 0.12,
  };
}

/** Apoya cada hojita sobre la superficie, que ya tiene que tener su relieve. */
export function placeFlakes({ layers }: Flakes, surface: Mesh, terrain: Terrain, hill: Mound | null, c: Contents) {
  const { radius, wallAt, heightAt, lightAt, wetLine } = terrain;
  const normals = surface.geometry.attributes.normal.array;
  const isMolded = hill !== null && c.mound > 0;
  // Mientras cae, las que llegan a la pared se pierden de a poco y vuelven a asomar en el medio.
  const isFalling = Math.min(1, Math.max(0, (c.pile - 0.6) / 0.35));
  const twirl = c.yerba * TUMBLES * TWIRL;
  for (const { mesh, state, seeds } of layers) {
    const matrices = mesh.instanceMatrix.array;
    const states = state.array;
    for (let i = 0; i < seeds.length; i++) {
      const flake = seeds[i];
      // Mientras sube el nivel, cada hojita rueda del montoncito hacia la pared.
      const along = Math.sqrt((flake.radius * flake.radius + c.yerba * TUMBLES) % 1);
      let share = along * 0.985;
      let { cos, sin, sector } = flake;
      let u = cos * share * radius;
      let v = sin * share * radius;
      let spin = twirl * flake.roll;
      if (isMolded) {
        const pull = c.mound * flake.follow;
        const dx = hill.driftX(u, v) * pull;
        const dz = hill.driftZ(u, v) * pull;
        u += dx;
        v += dz;
        spin += Math.sqrt(dx * dx + dz * dz) * ROLL * flake.roll;
        const far = Math.sqrt(u * u + v * v) || 1e-6;
        share = Math.min(0.985, far / radius);
        cos = u / far;
        sin = v / far;
        sector = (Math.round((Math.atan2(v, u) / TAU) * SECTORS) + SECTORS) % SECTORS;
      }
      const lump = lumps(u, v);
      const y = heightAt(u, v, lump);
      const r = share * Math.max(wallAt(y) - 0.0012, 0);
      const x = cos * r;
      const z = sin * r;
      // Se apoya según la pendiente que tiene abajo.
      const ring = Math.min(RINGS - 1, Math.max(0, Math.round(share * RINGS) - 1));
      const n = 3 * (1 + ring * SECTORS + sector);
      const [nx, ny, nz] = [normals[n], normals[n + 1], normals[n + 2]];
      const inSight = smoothstep(along, 0.02, 0.2) * (1 - smoothstep(along, 0.9, 1));
      const size = isFalling === 0 ? 1 : 1 - isFalling * (1 - inSight);
      const { lift } = flake;
      writeMatrix(matrices, i * 16, flake, size, spin, nx, ny, nz, x + nx * lift, y + ny * lift, z + nz * lift);
      states[i * 2] = wetLine(x, y, z);
      states[i * 2 + 1] = lightAt(x, y, z, lump);
    }
    mesh.instanceMatrix.needsUpdate = state.needsUpdate = true;
  }
}

/**
 * Matriz de una hojita: acostada sobre la pendiente, girada `spin` y con su propia inclinación.
 * Son miles por cuadro: va todo en números sueltos, sin crear nada.
 */
function writeMatrix(
  out: ArrayLike<number> & { [i: number]: number },
  o: number,
  { turn, scale }: { turn: Quaternion; scale: readonly [number, number, number] },
  size: number,
  spin: number,
  nx: number,
  ny: number,
  nz: number,
  x: number,
  y: number,
  z: number,
) {
  // De parada a perpendicular a la pendiente.
  const tilt = 1 / Math.sqrt(2 * (1 + ny));
  const [ax, az, aw] = [nz * tilt, -nx * tilt, (1 + ny) * tilt];
  const [sy, cy] = [Math.sin(spin / 2), Math.cos(spin / 2)];
  const [bx, by, bz, bw] = [ax * cy - az * sy, aw * sy, ax * sy + az * cy, aw * cy];
  const { x: tx, y: ty, z: tz, w: tw } = turn;
  const qx = bw * tx + bx * tw + by * tz - bz * ty;
  const qy = bw * ty - bx * tz + by * tw + bz * tx;
  const qz = bw * tz + bx * ty - by * tx + bz * tw;
  const qw = bw * tw - bx * tx - by * ty - bz * tz;
  const [sizeX, sizeY, sizeZ] = [scale[0] * size, scale[1] * size, scale[2] * size];
  out[o] = (1 - 2 * (qy * qy + qz * qz)) * sizeX;
  out[o + 1] = 2 * (qx * qy + qz * qw) * sizeX;
  out[o + 2] = 2 * (qx * qz - qy * qw) * sizeX;
  out[o + 4] = 2 * (qx * qy - qz * qw) * sizeY;
  out[o + 5] = (1 - 2 * (qx * qx + qz * qz)) * sizeY;
  out[o + 6] = 2 * (qy * qz + qx * qw) * sizeY;
  out[o + 8] = 2 * (qx * qz + qy * qw) * sizeZ;
  out[o + 9] = 2 * (qy * qz - qx * qw) * sizeZ;
  out[o + 10] = (1 - 2 * (qx * qx + qy * qy)) * sizeZ;
  out[o + 12] = x;
  out[o + 13] = y;
  out[o + 14] = z;
  out[o + 15] = 1;
}
