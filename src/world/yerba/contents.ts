import { MathUtils } from "three";

/** Lo que se ve dentro del mate, de 0 a 1 salvo que diga otra cosa. */
export interface Contents {
  yerba: number;
  liquid: number;
  /** Si hay montañita, y por dónde va: segundos desde que se empezó a inclinar el mate. */
  mound: number;
  molding: number;
  /** Montoncito que se forma bajo el chorro de yerba. */
  pile: number;
  /** Yerba lavada: pierde color y espuma. */
  wear: number;
  /** Espumita: 1 cuando la cebada es ideal. */
  froth: number;
  /** Cuánto se hunde la bombilla: aparta la yerba y le da sombra. */
  dig: number;
  /** Dónde la toca, en metros desde el centro. */
  strawX: number;
  strawZ: number;
}

export const EMPTY: Contents = {
  yerba: 0,
  liquid: 0,
  mound: 0,
  molding: 0,
  pile: 0,
  wear: 0,
  froth: 0,
  dig: 0,
  strawX: 0,
  strawZ: 0,
};

interface Pace {
  /** Más alto, más rápido se acomoda. */
  speed: number;
  /** A esta distancia ya se lo da por acomodado. */
  close: number;
  /** Si al cambiar se corre la yerba, y no solo el agua o el color. */
  movesYerba: boolean;
}

const PACES: Record<Exclude<keyof Contents, "molding">, Pace> = {
  yerba: { speed: 9, close: 5e-4, movesYerba: true },
  liquid: { speed: 9, close: 5e-4, movesYerba: false },
  mound: { speed: 9, close: 5e-4, movesYerba: true },
  pile: { speed: 9, close: 5e-4, movesYerba: true },
  wear: { speed: 9, close: 5e-4, movesYerba: false },
  froth: { speed: 2.2, close: 5e-4, movesYerba: false },
  dig: { speed: 9, close: 5e-4, movesYerba: true },
  strawX: { speed: 30, close: 1e-5, movesYerba: true },
  strawZ: { speed: 30, close: 1e-5, movesYerba: true },
};

/** Acerca lo que se ve a lo que tiene que haber. Cuenta si cambió algo, y si se movió la yerba. */
export function settle(now: Contents, target: Contents, seconds: number) {
  let isChanged = false;
  let isMoved = false;
  if (target.mound > 0) {
    // La montañita va al compás del mate y de la bombilla, sin demora. Si la deshacen, se aplana como quedó.
    if (now.mound < 0.01) now.mound = 1;
    isChanged = isMoved = now.molding !== target.molding;
    now.molding = target.molding;
  }
  for (const [name, { speed, close, movesYerba }] of Object.entries(PACES)) {
    const key = name as keyof typeof PACES;
    const next = MathUtils.damp(now[key], target[key], speed, seconds);
    const settled = Math.abs(next - target[key]) < close ? target[key] : next;
    if (settled === now[key]) continue;
    now[key] = settled;
    isChanged = true;
    isMoved ||= movesYerba;
  }
  return { isChanged, isMoved };
}
