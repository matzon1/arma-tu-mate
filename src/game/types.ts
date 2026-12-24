import type { MateId, YerbaId } from "@/domain/catalog";

/** Dónde está parada la cámara: en singular, mirando uno solo de cerca. */
export type Station = "mates" | "mate" | "yerbas" | "yerba" | "mesa";

/** Qué se gira cuando se mira un mate de cerca. */
export type Subject = "mate" | "bombilla";

/** Lo que puede marcar el mouse: un mate o una yerba por su nombre, o algo de la mesa. */
export type Target = MateId | YerbaId | "bombilla" | "pava" | "termo" | "jarra";

export type HeldAction = "pasarAlTermo" | "echarYerba" | "cebar" | "tomar";

/** Lo que alguien tiene en la mano, y para qué. */
export interface Held {
  action: HeldAction;
  /** `auto` sigue sola hasta completar; `pressed` dura lo que dura el dedo. */
  mode: "pressed" | "auto";
  elapsed: number;
  /** Solo al cebar con un toque: cuánto falta servir, en mates. */
  remaining: number;
  /** Lo que había en el mate al agarrarlo. */
  full: number;
}
