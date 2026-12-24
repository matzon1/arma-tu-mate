import { findMate, MATES } from "./mates";
import type { Mate, MateId, Yerba } from "./types";
import { findYerba, YERBAS } from "./yerbas";

/** El tereré ya viene en su vaso; el resto usa el mate que eligió la persona. */
export function resolveMateId(mateId: MateId, yerba: Yerba): MateId {
  return yerba.preparation === "terere" ? "terere" : mateId;
}

/** El vaso es solo del tereré; los otros mates van con cualquier yerba de cebar. */
export function isValidPairing(mate: Mate, yerba: Yerba): boolean {
  return (mate.id === "terere") === (yerba.preparation === "terere");
}

/** La combinación de una URL, si existe y se puede preparar. */
export function findPairing(mateId: string, yerbaId: string) {
  const mate = findMate(mateId);
  const yerba = findYerba(yerbaId);
  return mate && yerba && isValidPairing(mate, yerba) ? { mate, yerba } : null;
}

export function allPairings(): { mate: Mate; yerba: Yerba }[] {
  return MATES.flatMap((mate) =>
    YERBAS.filter((yerba) => isValidPairing(mate, yerba)).map((yerba) => ({
      mate,
      yerba,
    })),
  );
}
