import { describe, expect, it } from "vitest";
import { AREA, Puddle } from "./puddle";

const settle = (puddle: Puddle) => {
  for (let i = 0; i < 2000 && puddle.flow(); i++);
};
const wetArea = (puddle: Puddle) =>
  puddle.height.reduce((sum, value) => sum + (value > 0.5 ? 1 : 0), 0) * (AREA.cell * 100) ** 2;

describe("charco", () => {
  it("se desparrama sin perder agua", () => {
    const puddle = new Puddle();
    puddle.add(-0.2, 0.05, 30, 0.012);
    const before = wetArea(puddle);
    settle(puddle);
    expect(puddle.volume).toBeCloseTo(30, 1);
    expect(wetArea(puddle)).toBeGreaterThan(before * 10);
    expect(wetArea(puddle)).toBeGreaterThan(120);
    expect(wetArea(puddle)).toBeLessThan(400);
  });

  it("una gota se queda donde cayó", () => {
    const puddle = new Puddle();
    puddle.add(0, 0, 0.05, 0);
    settle(puddle);
    expect(wetArea(puddle)).toBeLessThan(2);
  });

  it("en el borde de la zona no se rompe y al secar queda limpia", () => {
    const puddle = new Puddle();
    puddle.add(AREA.x + 0.01, AREA.z + 0.01, 60, 0.02);
    settle(puddle);
    expect(puddle.height.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < 60; i++) puddle.dry(0.85);
    expect(puddle.isDry).toBe(true);
    expect(puddle.volume).toBe(0);
  });
});
