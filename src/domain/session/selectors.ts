import {
  BRIM,
  FLAT_LIFE_FACTOR,
  IDEAL_LIQUID,
  MIN_YERBA,
  RESERVOIR_CAPACITY,
  TERERE_LIFE,
  YERBA_LIFE,
} from "./constants";
import type { Session } from "./types";

export const canTurnOnKettle = (s: Session) =>
  s.phase === "calentar" &&
  s.temperature !== null &&
  s.kettleStatus === "apagada";

export const canFillThermos = (s: Session) => s.phase === "termo";

export const canAddYerba = (s: Session) => s.phase === "yerba" && s.yerba < 1;

export const canFinishYerba = (s: Session) =>
  s.phase === "yerba" && s.yerba >= MIN_YERBA;

export const canFinishShape = (s: Session) =>
  s.phase === "forma" && s.shape !== null;

export const canPour = (s: Session) =>
  s.phase === "cebar" && s.failure === null && s.reservoir > 0;

export const canDrink = (s: Session) =>
  s.phase === "cebar" && s.failure === null && s.liquid > 0;

/** El agua ya tapa la yerba: de 0, todavía no, a 1, al ras del borde. */
export const flooding = (s: Session) => Math.max(0, (s.liquid - 1) / (BRIM - 1));

/** Mate cebado con la cantidad justa. */
export const isWellServed = (s: Session) =>
  s.phase === "cebar" &&
  s.preparation === "cebado" &&
  s.failure === null &&
  s.liquid >= IDEAL_LIQUID.from &&
  s.liquid <= IDEAL_LIQUID.to;

export const isReservoirEmpty = (s: Session) => s.reservoir === 0;

export const reservoirRatio = (s: Session) =>
  s.reservoir / RESERVOIR_CAPACITY[s.preparation];

/** Mates que rinde la yerba en las condiciones actuales. */
export function yerbaLife(s: Session): number {
  if (s.preparation === "terere") return TERERE_LIFE;
  const life = YERBA_LIFE[s.temperature ?? 80];
  return s.shape === "plana" ? life * FLAT_LIFE_FACTOR : life;
}

/** 1 es yerba nueva; 0, completamente lavada. */
export const yerbaFreshness = (s: Session) =>
  1 - s.yerbaWear;

export const isYerbaWashed = (s: Session) => s.yerbaWear === 1;
