import type { Recipe } from "@/domain/recipe";
import { useGame } from "@/game/store";

/** Lo que hay en la mesa, tal como está, listo para compartir. */
export function recipeOnTable(): Recipe | null {
  const { mateId, yerbaId, session, servingMl } = useGame.getState();
  if (!mateId || !yerbaId) return null;
  const { temperature, shape, preparation } = session;
  return { mateId, yerbaId, servingMl, temperature, shape: preparation === "terere" ? null : shape };
}
