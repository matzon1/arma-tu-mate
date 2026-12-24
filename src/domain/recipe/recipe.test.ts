import { describe, expect, it } from "vitest";
import { parseRecipe, recipeFields, type Recipe } from ".";

const baldo: Recipe = {
  mateId: "argentino", yerbaId: "baldo", temperature: 70, shape: "montanita", servingMl: 40,
};
const terere: Recipe = {
  mateId: "terere", yerbaId: "terere-paraguayo", temperature: null, shape: null, servingMl: 60,
};

describe("receta compartida", () => {
  it.each([baldo, terere])("va y vuelve sin perder nada", (recipe) => {
    expect(parseRecipe(recipeFields(recipe))).toEqual(recipe);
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
    expect(parseRecipe({ ...recipeFields(baldo), ...change })).toBeNull();
  });
});
