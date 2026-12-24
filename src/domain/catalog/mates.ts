import type { Mate, MateId } from "./types";

export const MATES: readonly Mate[] = [
  { id: "argentino", countryId: "argentina" },
  { id: "camionero", countryId: "uruguay" },
  { id: "terere", countryId: "paraguay" },
];

export function findMate(id: string): Mate | undefined {
  return MATES.find((mate) => mate.id === id);
}

/** El de al lado en la mesa; después del último viene el primero. */
export function neighborMate(id: MateId, step: 1 | -1): Mate {
  const index = MATES.findIndex((mate) => mate.id === id);
  return MATES[(index + step + MATES.length) % MATES.length];
}
