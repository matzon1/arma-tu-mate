import { describe, expect, it } from "vitest";
import { MATES, YERBAS } from "@/domain/catalog";
import type { Recipe } from "@/domain/recipe";
import { routesFor } from "@/lib/routes";
import { LANGS, preferredLang, TEXTS } from ".";
import { recipeInWords } from "./recipe";

const baldo: Recipe = {
  mateId: "argentino", yerbaId: "baldo", temperature: 70, shape: "montanita", servingMl: 40,
};
const terere: Recipe = {
  mateId: "terere", yerbaId: "terere-paraguayo", temperature: null, shape: null, servingMl: 60,
};

/** Cada texto con el camino hasta él. A las funciones se les pasa algo cualquiera. */
function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") {
    const sample = path.endsWith("recipe.cebado")
      ? [{ yerba: "Baldo", mate: "X", temperature: 70, shape: "montanita", ml: 40 }]
      : ["70", "75"];
    return leaves(value(...sample), path);
  }
  return Object.entries(value as object).flatMap(([key, inner]) => leaves(inner, `${path}.${key}`));
}

describe("textos", () => {
  const es = new Map(leaves(TEXTS.es));
  const en = new Map(leaves(TEXTS.en));

  it("los dos idiomas dicen lo mismo, sin huecos", () => {
    expect([...en.keys()]).toEqual([...es.keys()]);
    for (const [path, text] of [...es, ...en]) {
      expect(text.trim(), path).not.toBe("");
      expect(text, path).not.toMatch(/undefined|\[object|NaN/);
    }
  });

  it("no quedó nada en español en la versión en inglés", () => {
    // Son iguales en los dos: nombres propios y palabras del mate.
    const shared = /^\.(countries\.|mates\.(camionero|terere)\.short|mate\.(mate|bombilla)$|invitation\.(mate|yerba)$|home\.list|table\.yerba$)/;
    for (const [path, text] of en) if (!shared.test(path)) expect(text, path).not.toBe(es.get(path));
    // "Peperina", "poleo", "montañita" y los nombres propios sí llevan sus letras.
    const allowed = /montañita|Guaraní|Marías|Taragüi|tereré|Tereré|Córdoba|González|que haya unión/g;
    for (const [path, text] of en) expect(text.replace(allowed, ""), path).not.toMatch(/[áéíóúñü¿¡]/i);
  });

  it("cada mate y cada yerba tienen su ficha", () => {
    for (const lang of LANGS) {
      for (const { id } of MATES) expect(TEXTS[lang].mates[id].name).toBeTruthy();
      for (const { id } of YERBAS)
        for (const text of Object.values(TEXTS[lang].yerbas[id])) expect(text).toMatch(/\.$/);
    }
  });

  it("la receta se cuenta en una línea", () => {
    expect(recipeInWords(TEXTS.es, baldo)).toBe(
      "Baldo en mate argentino tradicional, a 70\u00a0°C, con montañita, 40\u00a0ml por cebada",
    );
    expect(recipeInWords(TEXTS.en, baldo)).toBe(
      "Baldo in a traditional Argentine mate, at 70\u00a0°C, with a montañita, 40\u00a0ml per pour",
    );
    expect(recipeInWords(TEXTS.es, terere)).toBe("Tereré paraguayo, 60\u00a0ml por cebada");
    expect(recipeInWords(TEXTS.en, terere)).toBe("Paraguayan tereré, 60\u00a0ml per pour");
  });

  it("en inglés, el agua va también en Fahrenheit", () => {
    expect(TEXTS.en.yerba.range(70, 75)).toBe("70–75 °C (158–167 °F)");
  });
});

describe("idioma de quien llega", () => {
  it.each([
    [undefined, "es-AR,es;q=0.9,en;q=0.8", "es"],
    [undefined, "en-US,en;q=0.9,es;q=0.8", "en"],
    [undefined, "pt-BR,pt;q=0.9,es;q=0.5,en;q=0.7", "en"],
    [undefined, "fr-FR", "en"],
    [undefined, "es;q=0", "en"],
    [undefined, null, "es"],
    [undefined, "*", "es"],
    [undefined, "fr-FR,*;q=0.5", "en"],
    ["es", "en-US", "es"],
    ["en", "es-AR", "en"],
    ["otro", "es-AR", "es"],
  ] as const)("con %j guardado y %j en el navegador, %s", (saved, header, lang) => {
    expect(preferredLang(saved, header)).toBe(lang);
  });
});

describe("enlace de una invitación", () => {
  it("lleva la receta entera, y el nombre solo si lo pusieron", () => {
    const link = routesFor("en").invitacion(baldo, "Ana Paz");
    expect(link).toBe("/en/invitacion/argentino/baldo?ml=40&agua=70&forma=montanita&de=Ana+Paz");
    expect(routesFor("es").invitacion(terere)).toBe("/es/invitacion/terere/terere-paraguayo?ml=60");
  });
});
