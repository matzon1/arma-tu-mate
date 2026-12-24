import { describe, expect, it } from "vitest";
import { parseRecipe, presetFields, type Recipe } from ".";

const baldo: Recipe = {
  mateId: "argentino", yerbaId: "baldo", temperature: 70, shape: "montanita", servingMl: 40,
};
const terere: Recipe = {
  mateId: "terere", yerbaId: "terere-paraguayo", temperature: null, shape: null, servingMl: 60,
};

/** Como llega desde la dirección. */
const fields = ({ mateId, yerbaId, ...preset }: Recipe) => ({ mate: mateId, yerba: yerbaId, ...presetFields(preset) });

describe("receta compartida", () => {
  it.each([baldo, terere])("va y vuelve sin perder nada", (recipe) => {
    expect(parseRecipe(fields(recipe))).toEqual(recipe);
  });

  it.each([
    { mate: "inventado" },
    { yerba: "terere-paraguayo" },
    { agua: "95" },
    { agua: "" },
    { forma: "torcida" },
    { ml: "9" },
    { ml: "101" },
    { ml: "40.5" },
    { ml: "Infinity" },
  ])("rechaza %o", (change) => {
    expect(parseRecipe({ ...fields(baldo), ...change })).toBeNull();
  });
});
