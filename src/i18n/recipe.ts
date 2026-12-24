import { findPairing } from "@/domain/catalog";
import type { Recipe } from "@/domain/recipe";
import type { Texts } from ".";

/** La elección en una línea, para la invitación y para el mail. */
export function recipeInWords(t: Texts, { mateId, yerbaId, temperature, shape, servingMl }: Recipe): string {
  const { yerba } = findPairing(mateId, yerbaId)!;
  const mate = t.mates[mateId];
  if (temperature === null || shape === null) return t.recipe.terere(mate.name, servingMl);
  return t.recipe.cebado({ yerba: yerba.name, mate: mate.inline, temperature, shape, ml: servingMl });
}
