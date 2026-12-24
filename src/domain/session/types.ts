import type { Preparation } from "@/domain/catalog";

export const TEMPERATURES = [70, 80, 90] as const;
export type Temperature = (typeof TEMPERATURES)[number];

export type YerbaShape = "montanita" | "plana";

/** Pasos en orden. El tereré arranca directamente en `cebar`. */
export type Phase = "calentar" | "termo" | "yerba" | "forma" | "cebar";

export type KettleStatus = "apagada" | "calentando" | "lista";

/** Cómo se arruina un mate: ahogando la yerba o derramando el agua en la mesa. */
export type Failure = "lavado" | "derrame";

/** Dónde cae el chorro. */
export type PourTarget = "mate" | "mesa";

export interface Session {
  preparation: Preparation;
  phase: Phase;
  temperature: Temperature | null;
  kettleStatus: KettleStatus;
  /** Grados actuales del agua. */
  waterTemperature: number;
  /** Yerba en el mate, de 0 a 1. */
  yerba: number;
  shape: YerbaShape | null;
  /** Agua en la pava, de 0 a 1. */
  kettleWater: number;
  /** Líquido en el termo o la jarra, medido en mates llenos. */
  reservoir: number;
  /** Líquido en el mate: 1 es lleno y `BRIM`, al ras del borde. */
  liquid: number;
  /** Mates terminados desde que empezó la sesión. */
  matesDrunk: number;
  /** Desgaste acumulado de la yerba actual: 0 es nueva y 1, lavada. */
  yerbaWear: number;
  /** Líquido que desbordó del mate, en mates llenos. */
  overflowed: number;
  /** Todo lo que hay derramado en la mesa, desborde incluido. */
  spilled: number;
  failure: Failure | null;
}

export type SessionAction =
  | { type: "elegirTemperatura"; temperature: Temperature }
  | { type: "encenderPava" }
  | { type: "calentar"; seconds: number }
  | { type: "pasarAlTermo"; seconds: number }
  | { type: "echarYerba"; seconds: number }
  | { type: "terminarYerba" }
  | { type: "elegirForma"; shape: YerbaShape }
  | { type: "terminarForma" }
  /** `amount` se mide en mates llenos: 0.5 es medio mate. */
  | { type: "cebar"; amount: number; target?: PourTarget }
  /** También en mates llenos. */
  | { type: "tomar"; amount: number }
  | { type: "rellenar" }
  | { type: "cambiarYerba" }
  | { type: "reintentar" };
