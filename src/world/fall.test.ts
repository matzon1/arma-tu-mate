import { describe, expect, it } from "vitest";
import { breath, createTrail, FALL, fallTime, lifeOf, TRAIL } from "./fall";

describe("caída de la yerba", () => {
  it("cae más rápido cuanto más largo es el camino, y siempre termina antes de volver a salir", () => {
    expect(fallTime(0.05, 0.2)).toBeLessThan(fallTime(0.12, 0.2));
    // Del pico al fondo del mate vacío hay menos de 14 centímetros.
    expect(lifeOf(0.14)).toBeLessThan(FALL.period);
    expect(lifeOf(0.14)).toBeLessThan((TRAIL.samples - 3) * TRAIL.step);
  });

  it("respira pero nunca se corta", () => {
    for (let time = 0; time < 12; time += 0.05) {
      expect(breath(time)).toBeGreaterThan(0.7);
      expect(breath(time)).toBeLessThanOrEqual(1);
    }
  });

  it("lo que ya salió no cambia aunque después se corte o se mueva el pico", () => {
    const trail = createTrail();
    const frame = 1 / 60;
    for (let i = 0; i < 60; i++) trail.advance(frame, { x: 1, y: 2, z: 3 }, 1);
    for (let i = 0; i < 15; i++) trail.advance(frame, { x: 5, y: 5, z: 5 }, 0);
    expect(trail.flowAt(0)).toBe(0);
    expect(trail.flowAt(0.15)).toBe(0);
    expect(trail.flowAt(0.35)).toBe(1);
    expect(trail.quiet).toBeCloseTo(15 * frame, 5);
    expect(Array.from(trail.data.slice(4 * 12, 4 * 13))).toEqual([1, 2, 3, 1]);
  });

  it("no pega saltos entre un cuadro y el siguiente", () => {
    const trail = createTrail();
    let last = 0;
    for (let i = 0; i < 90; i++) {
      trail.advance(1 / 60, { x: 0, y: 0, z: 0 }, Math.min(1, i / 40));
      const now = trail.flowAt(0.2);
      expect(Math.abs(now - last)).toBeLessThan(0.06);
      last = now;
    }
  });
});
