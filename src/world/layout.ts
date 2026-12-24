import { Vector3 } from "three";
import type { MateId, YerbaId } from "@/domain/catalog";

/** Todo el mundo está en metros. La mesa está centrada en el origen. */
export const TABLE_Y = 0.798;

/** Las medidas de la casa están en `blender/cocina.py`. */
export const ROOM = { back: -1.5 };

/** Mueble con estantes, a la derecha del fondo. */
export const SHELVES = { x: 0.86, rows: [1.86, 1.53], cabinetTop: 1.181 };

type Point = readonly [number, number, number];

export const MATE_DISPLAY: Record<MateId, Point> = {
  argentino: [-0.25, TABLE_Y, 0.07],
  camionero: [0, TABLE_Y, 0.09],
  terere: [0.25, TABLE_Y, 0.07],
};

const [upper, lower] = SHELVES.rows;
const shelfZ = ROOM.back + 0.11;
const cabinetZ = ROOM.back + 0.38;
export const PACK_SHELF: Record<Exclude<YerbaId, "terere-paraguayo">, Point> = {
  playadito: [SHELVES.x - 0.27, upper, shelfZ],
  taragui: [SHELVES.x - 0.09, upper, shelfZ],
  andresito: [SHELVES.x + 0.09, upper, shelfZ],
  cbse: [SHELVES.x + 0.27, upper, shelfZ],
  "la-merced": [SHELVES.x - 0.21, lower, shelfZ],
  union: [SHELVES.x, lower, shelfZ],
  mananita: [SHELVES.x + 0.21, lower, shelfZ],
  baldo: [SHELVES.x - 0.4, SHELVES.cabinetTop, cabinetZ],
  canarias: [SHELVES.x - 0.23, SHELVES.cabinetTop, cabinetZ],
};
export const TERERE_SHELF = {
  jug: [SHELVES.x + 0.3, SHELVES.cabinetTop, cabinetZ] as Point,
  glass: [SHELVES.x + 0.45, SHELVES.cabinetTop, cabinetZ + 0.03] as Point,
};

/** Lugares de trabajo sobre la mesa. */
export const WORK = {
  mate: [-0.2, TABLE_Y, 0.03] as Point,
  thermos: [0.05, TABLE_Y, -0.05] as Point,
  kettle: [0.35, TABLE_Y, -0.06] as Point,
  pack: [-0.42, TABLE_Y, -0.05] as Point,
  cup: [0.17, TABLE_Y, 0.05] as Point,
  jug: [0.08, TABLE_Y, 0] as Point,
};

/** El plato con medialunas: queda siempre en el mismo lugar, al fondo. */
export const PASTRIES: Point = [-0.115, TABLE_Y, -0.272];

/** Por dónde baja el cable de la pava, en el borde de atrás de la mesa. */
export const CORD_EXIT: Point = [0.13, TABLE_Y, -0.41];

/** Termo y pava corridos hacia atrás mientras se elige el mate. */
export const BACKSTAGE = {
  thermos: [-0.36, TABLE_Y, -0.2] as Point,
  kettle: [0.37, TABLE_Y, -0.2] as Point,
};

/** Puntos compartidos entre objetos: de dónde sale y dónde cae lo que se vierte. */
export const anchors = {
  thermosSpout: new Vector3(),
  thermosMouth: new Vector3(WORK.thermos[0], TABLE_Y + 0.2735, WORK.thermos[2]),
  kettleSpout: new Vector3(),
  jugSpout: new Vector3(),
  packMouth: new Vector3(),
  /** Dónde está apoyado el paquete en uso. */
  packRest: new Vector3(...WORK.pack),
  mateSurface: new Vector3(...WORK.mate),
  /** Punta del montoncito que se va formando mientras cae la yerba. */
  pileTop: new Vector3(...WORK.mate),
  /** Donde pega el chorro: la yerba, el borde del mate o la mesa. */
  landing: new Vector3(...WORK.mate),
  /** Boca del mate, esté en la mesa o en la mano. */
  mateTop: new Vector3(...WORK.mate),
};
