import type { YerbaId } from "./types";

/**
 * El agua que le va a cada yerba, en °C. Las fuentes están en el README: si se cambia un dato,
 * hay que cambiar también su fuente.
 *
 * Ninguna marca publica una temperatura propia. El rango sale del tipo de yerba,
 * y `kettle` es la opción de la pava que cae adentro.
 */
export interface Water {
  from: number;
  to: number;
  kettle: 70 | 80 | 90;
}

const MILD: Water = { from: 70, to: 75, kettle: 70 };
const CLASSIC: Water = { from: 75, to: 80, kettle: 80 };
const FINE: Water = { from: 65, to: 75, kettle: 70 };

/** `null`: va fría. */
export const WATER: Record<YerbaId, Water | null> = {
  playadito: MILD,
  taragui: CLASSIC,
  andresito: CLASSIC,
  cbse: MILD,
  "la-merced": CLASSIC,
  union: MILD,
  mananita: MILD,
  baldo: FINE,
  canarias: FINE,
  "terere-paraguayo": null,
};
