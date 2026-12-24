import type { HeldAction } from "./types";

/** Lo que tarda el objeto en llegar a su lugar antes de que caiga algo. */
export const REACH_SECONDS = 0.75;
/** El paquete hace más camino: se levanta, cruza y recién ahí se vuelca. */
export const PACK_REACH_SECONDS = 1.15;
/** La pava también: sube, cruza por arriba del asa del termo y se inclina despacio. */
export const KETTLE_REACH_SECONDS = 1.5;

export const REACH: Record<HeldAction, number> = {
  echarYerba: PACK_REACH_SECONDS,
  pasarAlTermo: KETTLE_REACH_SECONDS,
  cebar: REACH_SECONDS,
  tomar: REACH_SECONDS,
};

/** Caudal del paquete o de la pava cuando salen a pleno. */
export const FULL_FLOW = 0.6;
/** Mates por segundo con el termo volcado del todo. */
export const MAX_POUR_RATE = 0.75;
/** Inclinación del termo o la jarra cuando nadie la elige. */
export const REST_TILT = 0.4;
/** Más allá de esto, el chorro ya no entra por la boca del mate. */
export const MOUTH_REACH = 0.034;
/** Hasta dónde se puede correr el chorro sobre la mesa. */
export const AIM_RANGE = [-0.17, 0.16] as const;

export const isOverMate = (aim: number) => Math.abs(aim) < MOUTH_REACH;

/** Hay que pasar un mínimo de inclinación para que empiece a salir. */
export const tiltToFlow = (tilt: number) => (tilt < 0.08 ? 0 : 0.1 + 0.9 * tilt * tilt);

/** Al llenar el termo empieza como un hilito, se afirma y termina en gotas. */
export const kettleFlow = (sinceStart: number, water: number) =>
  Math.min(1, 0.12 + sinceStart / 0.8) * Math.min(1, 0.18 + water / 0.14);

/** La yerba asoma de a poco, y al final caen las últimas hojitas. */
export const packFlow = (sinceStart: number, missing: number) =>
  Math.min(1, 0.12 + sinceStart / 0.6) * Math.min(1, 0.2 + missing / 0.17);
