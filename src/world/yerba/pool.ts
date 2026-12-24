import {
  Color,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  SphereGeometry,
  Vector2,
} from "three";
import { discGeometry } from "../geometry/disc";
import { bubbly, frothy } from "../materials/froth";
import { JUICE, type Photo } from "../materials/yerba";

const RINGS = 26;
const SECTORS = 112;
const BUBBLES = 300;
/** Cuadraditos en los que se mide a cuánto está la orilla. */
const CELLS = 72;
/** Metros que cubre la foto de la yerba que flota. */
const TILE = 0.024;
const { smoothstep } = MathUtils;

const TEA = new Color("#a7a76c").multiplyScalar(1.9);
const FLAT_TEA = new Color("#8d8250").multiplyScalar(1.7);
const RIM = new Color("#f3f0cf");

/** Cómo está el agua ahora. Todo en metros. */
export interface PoolState {
  radius: number;
  y: number;
  /** Alto de la yerba en cada lugar: donde pasa el agua, es orilla. */
  groundAt: (x: number, z: number) => number;
  lightAt: (x: number, z: number) => number;
  /** Ruido suave, de -1 a 1 más o menos. */
  lumpAt: (x: number, z: number) => number;
  straw: { x: number; z: number; dig: number };
  /** Espumita y desgaste de la yerba, de 0 a 1. */
  froth: number;
  wear: number;
}

/** La superficie del agua (o del jugo), con la espuma de la orilla y las burbujas sueltas. */
export function createPool(juice: boolean, water: Photo, foam: Photo, random: () => number) {
  const geometry = discGeometry(RINGS, SECTORS, { position: 3, normal: 3, uv: 2, color: 3, froth: 1 });
  const { normal } = geometry.attributes;
  for (let i = 0; i < normal.count; i++) normal.setY(i, 1);

  const surface = new Mesh(
    geometry,
    juice
      ? new MeshPhysicalMaterial({
          roughness: 0.18, specularIntensity: 0.5, transparent: true, opacity: 0.55, vertexColors: true,
        })
      : frothy(
          new MeshPhysicalMaterial({
            ...water,
            normalScale: new Vector2(0.55, 0.55),
            roughness: 0.3,
            specularIntensity: 0.6,
            transparent: true,
            opacity: 0.97,
            vertexColors: true,
          }),
          foam,
        ),
  );

  const rim = RIM.clone();
  const glass = new MeshPhysicalMaterial({
    color: juice ? "#f3b04a" : "#c9c88c",
    roughness: juice ? 0.16 : 0.08,
    specularIntensity: juice ? 0.5 : 0.9,
    transparent: true,
    opacity: juice ? 0.38 : 0.1,
    depthWrite: false,
  });
  const bubbles = new InstancedMesh(
    new SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    juice ? glass : bubbly(glass, rim),
    BUBBLES,
  );
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 1;
  const seeds = Array.from({ length: BUBBLES }, () => ({
    angle: random() * Math.PI * 2,
    share: juice && random() < 0.5 ? 0.88 + random() * 0.08 : Math.sqrt(random()),
    size: 0.00035 + Math.pow(random(), juice ? 3 : 2.4) * (juice ? 0.0015 : 0.0014),
    /** Cuánta espuma tiene que haber para que aparezca. */
    turn: 0.1 + random() * 0.72,
  }));

  const helper = new Object3D();
  const shore = new Float32Array(CELLS * CELLS);

  /** A cuántos metros está la orilla más cercana: de la montañita, de la pared o de la bombilla. */
  function measureShore({ radius, y, groundAt, straw }: PoolState) {
    const cell = (radius * 2) / (CELLS - 1);
    for (let j = 0; j < CELLS; j++) {
      for (let i = 0; i < CELLS; i++) {
        const [x, z] = [i * cell - radius, j * cell - radius];
        const isWater =
          x * x + z * z < radius * radius &&
          !(straw.dig > 0.2 && Math.hypot(x - straw.x, z - straw.z) < 0.0036) &&
          groundAt(x, z) < y;
        shore[j * CELLS + i] = isWater ? 1 : 0;
      }
    }
    // Dos pasadas, de ida y de vuelta, alcanzan para medir en todas las direcciones.
    const near = (i: number, j: number, from: readonly (readonly [number, number, number])[]) => {
      let best = shore[j * CELLS + i];
      for (const [di, dj, far] of from) {
        const [a, b] = [i + di, j + dj];
        const there = a < 0 || b < 0 || a >= CELLS || b >= CELLS ? 0 : shore[b * CELLS + a];
        best = Math.min(best, there + far * cell);
      }
      shore[j * CELLS + i] = best;
    };
    const D = Math.SQRT2;
    const go = [[-1, 0, 1], [0, -1, 1], [-1, -1, D], [1, -1, D]] as const;
    const back = [[1, 0, 1], [0, 1, 1], [1, 1, D], [-1, 1, D]] as const;
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) near(i, j, go);
    for (let j = CELLS - 1; j >= 0; j--) for (let i = CELLS - 1; i >= 0; i--) near(i, j, back);
  }

  function shoreAt(x: number, z: number, radius: number) {
    const u = Math.min(CELLS - 1.001, Math.max(0, ((x + radius) / (radius * 2)) * (CELLS - 1)));
    const v = Math.min(CELLS - 1.001, Math.max(0, ((z + radius) / (radius * 2)) * (CELLS - 1)));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    const k = j * CELLS + i;
    return (shore[k] * (1 - s) + shore[k + 1] * s) * (1 - t) + (shore[k + CELLS] * (1 - s) + shore[k + CELLS + 1] * s) * t;
  }

  /** Un collar parejo pero no igual en todos lados, y alguna mancha que se va para adentro. */
  function frothAt(x: number, z: number, { radius, froth, lumpAt }: PoolState) {
    if (froth < 0.01) return 0;
    const far = shoreAt(x, z, radius);
    const wide = 0.0026 + 0.0022 * lumpAt(x * 1.3 + 0.011, z * 1.3);
    const collar = Math.exp(-((far / Math.max(0.0011, wide)) ** 1.35));
    const patch = smoothstep(lumpAt(x * 0.9 + 0.02, z * 0.9 + 0.007), 0.02, 0.4) * Math.exp(-((far / 0.0075) ** 2));
    return froth * Math.min(1.06, 1.14 * collar + 0.72 * patch + 0.1);
  }

  function lay(state: PoolState) {
    const { radius, y, lightAt, wear } = state;
    if (!juice) measureShore(state);
    const { position, uv, color, froth } = geometry.attributes;
    const place = (i: number, share: number, angle: number) => {
      const [x, z] = [Math.cos(angle) * share * radius, Math.sin(angle) * share * radius];
      const foamy = juice ? 0 : frothAt(x, z, state);
      const shade = (1 - (juice ? 0.4 : 0.22) * smoothstep(share, 0.7, 1)) * (juice ? 1 : lightAt(x, z));
      // La espuma es gordita: sube un poco del agua.
      position.setXYZ(i, x, y + foamy * 0.0007, z);
      uv.setXY(i, x / TILE, z / TILE);
      color.setXYZ(i, shade, shade, shade);
      froth.setX(i, foamy);
    };
    place(0, 0, 0);
    for (let ring = 0; ring < RINGS; ring++)
      for (let s = 0; s < SECTORS; s++) place(1 + ring * SECTORS + s, (ring + 1) / RINGS, (s / SECTORS) * Math.PI * 2);
    for (const attribute of [position, uv, color, froth]) attribute.needsUpdate = true;
    geometry.computeBoundingSphere();

    const light = lightAt(straightAhead(state), 0);
    if (juice) surface.material.color.copy(JUICE).multiplyScalar(Math.max(light, 0.9));
    else {
      surface.material.color.copy(TEA).lerp(FLAT_TEA, wear);
      rim.copy(RIM).multiplyScalar(0.42 * light);
      glass.color.set("#c9c88c").multiplyScalar(light);
    }

    seeds.forEach(({ angle, share, size, turn }, i) => {
      const reach = share * (radius - size);
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      const isCovered = state.groundAt(x, z) > y - 0.0004;
      const grown = juice ? (i < BUBBLES * 0.43 ? 1 : 0) : smoothstep(frothAt(x, z, state) - turn, 0, 0.16);
      helper.position.set(x, y + (juice ? 0 : 0.0004 * grown), z);
      helper.scale.setScalar(isCovered ? 0 : size * grown);
      helper.scale.y *= 0.8;
      helper.updateMatrix();
      bubbles.setMatrixAt(i, helper.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
  }

  return { surface, bubbles, lay };
}

/** Un lugar con agua para medir la luz: el lado de la bombilla. */
const straightAhead = ({ radius }: PoolState) => radius * 0.45;
