/** Las medidas de cada bombilla y cómo queda apoyada contra el borde del mate. */
import type { MateId } from "@/domain/catalog";
import { innerRadius, levels, VESSELS } from "./geometry/vessels";

export interface StrawShape {
  /** Punta y boca en el plano del modelo, y medio ancho de cada una. */
  tip: readonly [number, number];
  mouth: readonly [number, number];
  low: number;
  high: number;
  /** Medio grosor del caño, y para dónde va donde entra en la yerba. */
  tube: number;
  stem: readonly [number, number];
  /** Del medio a la parte más lejana: lo que barre al girar en el aire. */
  reach: number;
}

/** Con las mismas medidas se calculó la sombra de cada una en `blender/sombras.py`. */
export const STRAWS: Record<MateId, StrawShape> = {
  argentino: { tip: [0.0045, -0.0637], mouth: [0.101, 0.111], low: 0.0077, high: 0.0048, tube: 0.0036, stem: [0.243, 0.97], reach: 0.101 },
  camionero: { tip: [0.0002, -0.0585], mouth: [0.107, 0.1455], low: 0.0107, high: 0.0052, tube: 0.0043, stem: [0.303, 0.953], reach: 0.12 },
  terere: { tip: [0.01, -0.075], mouth: [0.064, 0.143], low: 0.0088, high: 0.0049, tube: 0.0046, stem: [0.148, 0.989], reach: 0.1145 },
};
/** En el modelo, a cuánto del origen cruza la altura de la yerba. */
export const crossingOf = ({ tip, stem }: StrawShape) => tip[0] - (tip[1] * stem[0]) / stem[1];

export interface Seat {
  /** Dónde sale de la yerba, y para qué lado del mate se recuesta. */
  x: number;
  z: number;
  turn: number;
  /** Lo que se inclina de más para llegar al borde, en radianes. */
  lean: number;
  /** Dónde queda el origen del modelo, medido desde donde sale de la yerba. */
  model: readonly [number, number, number];
}

/**
 * Del lado contrario a la montañita y un poco para atrás: no tapa el agua ni se cruza con el termo.
 * La del tereré va para adelante: atrás quedaría escondida por la naranja.
 */
const TURNS: Record<MateId, number> = { argentino: 0.95, camionero: 0.95, terere: -1.1 };
/** Que se toquen sin atravesarse. */
const TOUCH = 0.0002;
/** Lo que ocupa el filtro a lo hondo: es chato. */
const FLAT = 0.0045;

/** Busca la pose: el caño toca el borde del mate, pasa el cuello y el filtro no llega al fondo. */
function seatOf(id: MateId): Seat {
  const shape = STRAWS[id];
  const { inner, mouthY, floorY } = VESSELS[id];
  const level = levels(VESSELS[id], { yerba: 1, liquid: 0, mound: 0 }).yerba;
  const natural = shape.stem[0] / shape.stem[1];
  /** Medio del caño a una altura, con esa pendiente y tocando el borde. */
  const center = (y: number, slope: number) =>
    innerRadius(inner, mouthY) - shape.tube * Math.hypot(1, slope) - TOUCH - slope * (mouthY - y);
  const passesNeck = (slope: number) => {
    for (let y = level - 0.03; y < mouthY; y += 0.001)
      if (innerRadius(inner, y) - shape.tube * Math.hypot(1, slope) - TOUCH / 2 < center(y, slope)) return false;
    return true;
  };
  let slope = natural;
  while (!passesNeck(slope) && slope < 0.6) slope += 0.004;

  const down = Math.hypot(1, slope);
  const length = Math.hypot(shape.tip[0] - crossingOf(shape), shape.tip[1]);
  const fits = (lift: number) => {
    const y = level - (length - lift) / down;
    return y > floorY && Math.hypot(center(y, slope) + FLAT, shape.low * 0.7) < innerRadius(inner, y);
  };
  let lift = 0;
  while (!fits(lift) && lift < 0.03) lift += 0.0005;

  const turn = TURNS[id];
  const out = center(level, slope);
  return {
    x: out * Math.cos(turn),
    z: -out * Math.sin(turn),
    turn,
    lean: Math.atan(natural) - Math.atan(slope),
    model: [shape.stem[0] * lift - crossingOf(shape), shape.stem[1] * lift, 0],
  };
}

export const SEATS: Record<MateId, Seat> = {
  argentino: seatOf("argentino"),
  camionero: seatOf("camionero"),
  terere: seatOf("terere"),
};

/**
 * De qué manera entra, de 0 a 1: el filtro es más ancho que el caño, así que baja un poco
 * despegado del borde y parado, y recién al final se recuesta.
 */
export function wayIn(t: number, id: MateId) {
  const { low, tube } = STRAWS[id];
  const ease = (from: number, to: number) => {
    const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return 1 - s * s * (3 - 2 * s);
  };
  return { aside: (low - tube + 0.004) * ease(0.3, 0.86), upright: 0.11 * ease(0.52, 1) };
}
