import { findPairing, type MateId, type Preparation, type YerbaId } from "@/domain/catalog";
import { TEMPERATURES, VESSEL_ML, type Temperature, type YerbaShape } from "@/domain/session";

/** Cómo lo toma alguien: lo que elige en la mesa, más allá del mate y la yerba. */
export interface Preset {
  /** `null` en el tereré, que va frío. */
  temperature: Temperature | null;
  shape: YerbaShape | null;
  servingMl: number;
}

/** Una elección completa, lista para compartir. */
export interface Recipe extends Preset {
  mateId: MateId;
  yerbaId: YerbaId;
}

/** Se puede pedir más de lo que entra: ahí está la gracia de no pasarse. */
export const MIN_SERVING_ML = 10;
export const maxServingMl = (preparation: Preparation) => VESSEL_ML[preparation] * 2;

const SHAPES: readonly YerbaShape[] = ["montanita", "plana"];

/** Lo que llega de afuera (un enlace o un formulario) es texto cualquiera: se queda solo lo válido. */
export function parsePreset(raw: Record<string, unknown>, preparation: Preparation): Preset | null {
  const servingMl = Number(raw.ml);
  if (!Number.isInteger(servingMl) || servingMl < MIN_SERVING_ML || servingMl > maxServingMl(preparation))
    return null;
  if (preparation === "terere") return { temperature: null, shape: null, servingMl };
  const temperature = TEMPERATURES.find((value) => value === Number(raw.agua));
  const shape = SHAPES.find((value) => value === raw.forma);
  return temperature && shape ? { temperature, shape, servingMl } : null;
}

export function parseRecipe(raw: Record<string, unknown>): Recipe | null {
  const pairing = findPairing(String(raw.mate), String(raw.yerba));
  const preset = pairing && parsePreset(raw, pairing.yerba.preparation);
  return preset && { mateId: pairing.mate.id, yerbaId: pairing.yerba.id, ...preset };
}

/** El camino inverso de `parsePreset`. */
export function presetFields({ temperature, shape, servingMl }: Preset): Record<string, string> {
  return {
    ml: String(servingMl),
    ...(temperature !== null && { agua: String(temperature) }),
    ...(shape !== null && { forma: shape }),
  };
}

export const recipeFields = (recipe: Recipe): Record<string, string> => ({
  mate: recipe.mateId,
  yerba: recipe.yerbaId,
  ...presetFields(recipe),
});
