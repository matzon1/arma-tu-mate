import { describe, expect, it } from "vitest";
import { createSession, type Session } from "@/domain/session";
import { frothOf, isIdealPour } from "./froth";

const served = (liquid: number, temperature: Session["temperature"] = 70) => ({
  yerbaId: "playadito" as const,
  held: null,
  session: { ...createSession("cebado"), phase: "cebar" as const, temperature, liquid },
});

describe("espumita", () => {
  it("es plena con la cantidad justa y el agua a la temperatura de la yerba", () => {
    expect(frothOf(served(0.8))).toBe(1);
    expect(isIdealPour(served(0.8))).toBe(true);
  });
  it("con poca agua todavía no se forma, y si se pasa se pierde", () => {
    expect(frothOf(served(0.2))).toBe(0);
    expect(frothOf(served(1.4))).toBe(0);
    expect(isIdealPour(served(0.4))).toBe(false);
    expect(isIdealPour(served(1.2))).toBe(false);
  });
  it("con otra temperatura hace menos y no es ideal", () => {
    expect(frothOf(served(0.8, 90))).toBeGreaterThan(0);
    expect(frothOf(served(0.8, 90))).toBeLessThan(0.6);
    expect(isIdealPour(served(0.8, 90))).toBe(false);
  });
  it("el tereré no hace", () => {
    expect(frothOf({ yerbaId: "terere-paraguayo", session: { ...createSession("terere"), liquid: 0.8 } })).toBe(0);
  });
});
