import { CatmullRomCurve3, Vector3 } from "three";
import type { MateId } from "@/domain/catalog";
import { BRIM } from "@/domain/session";

/** Par [radio, altura]. */
export type ProfilePoint = readonly [number, number];

export interface VesselSpec {
  /** Pared interior, del borde al fondo. */
  inner: readonly ProfilePoint[];
  mouthY: number;
  floorY: number;
  /** Hasta dónde llegan la yerba y el líquido: parte del alto interior. */
  fill: { yerba: number; liquid: number };
  /** Desnivel de la montañita, simulada en `mound.ts`: cuánto sube de un lado y baja del otro. */
  mound?: { rise: number; drop: number };
  /** En vidrio se ve al líquido subir entre la yerba, desde el fondo. */
  isClear?: true;
}

/** El vaso se tornea con esta misma curva: así la yerba queda pegada al vidrio, sin aire en el medio. */
const rounded = (profile: readonly ProfilePoint[]): ProfilePoint[] =>
  new CatmullRomCurve3(profile.map(([r, y]) => new Vector3(r, y, 0)), false, "centripetal")
    .getPoints(profile.length * 8)
    .map(({ x, y }) => [Math.max(x, 0), y]);

/** Tres cuartos de yerba, y el agua apenas la cubre: nunca llega al borde. */
const MATE_FILL = { yerba: 0.75, liquid: 0.78 };

export const VESSELS: Record<MateId, VesselSpec> = {
  argentino: {
    inner: [
      [0.0385, 0.105], [0.0355, 0.097], [0.0312, 0.084], [0.0328, 0.073],
      [0.0372, 0.06], [0.0365, 0.046], [0.028, 0.03], [0.012, 0.022], [0, 0.021],
    ],
    mouthY: 0.105,
    floorY: 0.021,
    fill: MATE_FILL,
    mound: { rise: 0.0085, drop: 0.0095 },
  },
  camionero: {
    inner: [
      [0.0398, 0.1015], [0.0403, 0.0885], [0.0405, 0.082], [0.042, 0.066],
      [0.0425, 0.048], [0.037, 0.03], [0.022, 0.018], [0, 0.015],
    ],
    mouthY: 0.1015,
    floorY: 0.015,
    fill: MATE_FILL,
    mound: { rise: 0.011, drop: 0.0122 },
  },
  terere: {
    inner: rounded([
      [0.036, 0.118], [0.0395, 0.1], [0.0432, 0.07], [0.0425, 0.045],
      [0.036, 0.02], [0.027, 0.0105], [0, 0.01],
    ]),
    mouthY: 0.118,
    floorY: 0.01,
    // El jugo llega justo hasta la yerba: queda entre las hojas y no encima.
    fill: { yerba: 0.73, liquid: 0.73 },
    isClear: true,
  },
};

/** Radio interior a una altura dada. */
export function innerRadius(profile: readonly ProfilePoint[], y: number): number {
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    if (y <= y0 && y >= y1) return r1 + ((r0 - r1) * (y - y1)) / (y0 - y1 || 1);
  }
  return y > profile[0][1] ? profile[0][0] : 0;
}

const TABLE = 1024;
/**
 * Lo mismo que `innerRadius`, ya calculado a muchas alturas: para preguntarlo miles de veces por
 * cuadro. El error es menor a un décimo de milímetro donde se apoya la yerba.
 */
export function radiusTable(profile: readonly ProfilePoint[]): (y: number) => number {
  const top = profile[0][1];
  const bottom = profile[profile.length - 1][1];
  const step = (top - bottom) / TABLE;
  const radii = Float64Array.from({ length: TABLE + 2 }, (_, i) =>
    innerRadius(profile, Math.min(top, bottom + i * step)),
  );
  return (y) => {
    if (y < bottom) return 0;
    const at = Math.min(TABLE, (y - bottom) / step);
    const i = Math.floor(at);
    return radii[i] + (radii[i + 1] - radii[i]) * (at - i);
  };
}

/** Cono que deja la yerba al caer: lo que sube en el medio, falta contra la pared. */
export const PILE = 0.0125;
export function pileAt(x: number, z: number, radius: number, pile: number) {
  if (pile === 0) return 0;
  const share = Math.min(1, Math.sqrt(x * x + z * z) / radius);
  const cone = 1 - Math.sqrt(share * share + 0.012);
  return pile * PILE * Math.min(1, radius / 0.034) * (cone - 1 / 3);
}

/**
 * Alturas en metros desde la base. Con `liquid` de 1 a `BRIM` el agua tapa la yerba y sube
 * hasta el ras del borde. `landing` es donde pega el chorro: la yerba,
 * o el líquido cuando ya la tapa.
 */
export function levels(spec: VesselSpec, contents: { yerba: number; liquid: number; mound: number }) {
  const depth = spec.mouthY - spec.floorY;
  const yerba = spec.floorY + 0.002 + (depth * spec.fill.yerba - 0.002) * contents.yerba;
  // Con montañita el agua se junta en el hueco y deja seca la parte de arriba.
  const hollow = yerba - contents.mound * (spec.mound?.drop ?? 0) - 0.002;
  const low = spec.isClear ? spec.floorY : hollow;
  const high = spec.floorY + depth * spec.fill.liquid - contents.mound * 0.0065;
  const over = Math.max(0, contents.liquid - 1) / (BRIM - 1);
  const liquid =
    low + (high - low) * Math.min(1, contents.liquid) + (spec.mouthY - 0.0012 - high) * over;
  return { yerba, liquid, landing: Math.max(hollow, liquid) };
}
