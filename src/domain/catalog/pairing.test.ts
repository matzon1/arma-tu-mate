import { describe, expect, it } from "vitest";
import { neighborMate } from "./mates";
import { TEMPERATURES } from "@/domain/session";
import { allPairings, findYerba, resolveMateId, WATER, YERBAS, yerbasOf } from ".";

describe("catálogo", () => {
  it("tiene las yerbas de cada país", () => {
    expect(yerbasOf("argentina").map((y) => y.id)).toEqual([
      "playadito", "taragui", "andresito", "cbse", "la-merced", "union", "mananita",
    ]);
    expect(yerbasOf("uruguay").map((y) => y.id)).toEqual(["baldo", "canarias"]);
    expect(yerbasOf("paraguay")).toHaveLength(1);
  });

  it("el tereré siempre va en su vaso", () => {
    expect(resolveMateId("camionero", findYerba("terere-paraguayo")!)).toBe("terere");
    expect(resolveMateId("camionero", findYerba("baldo")!)).toBe("camionero");
  });

  it("cada yerba tiene una temperatura que la pava puede dar, dentro de su rango", () => {
    for (const { id, preparation } of YERBAS) {
      const water = WATER[id];
      if (preparation === "terere") {
        expect(water).toBeNull();
        continue;
      }
      expect(TEMPERATURES).toContain(water!.kettle);
      expect(water!.kettle).toBeGreaterThanOrEqual(water!.from);
      expect(water!.kettle).toBeLessThanOrEqual(water!.to);
    }
  });

  it("genera cada combinación válida una sola vez", () => {
    // 2 mates por cada yerba de cebar, más el tereré armado.
    const keys = allPairings().map((p) => `${p.mate.id}/${p.yerba.id}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength((YERBAS.length - 1) * 2 + 1);
  });

  it("las flechas dan la vuelta a los tres mates", () => {
    expect(neighborMate("argentino", 1).id).toBe("camionero");
    expect(neighborMate("terere", 1).id).toBe("argentino");
    expect(neighborMate("argentino", -1).id).toBe("terere");
  });
});
