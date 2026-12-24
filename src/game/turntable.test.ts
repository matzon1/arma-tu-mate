import { describe, expect, it } from "vitest";
import { createTurntable } from "./turntable";

const FRAME = 1 / 60;
const pass = (table: ReturnType<typeof createTurntable>, seconds: number) => {
  for (let t = 0; t < seconds; t += FRAME) table.advance(FRAME);
};

describe("girar el mate", () => {
  it("sigue al dedo, y para el lado que va", () => {
    const table = createTurntable();
    table.grab();
    table.drag(100, 0);
    const right = table.yaw;
    expect(right).toBeGreaterThan(0.5);
    table.drag(-200, 0);
    expect(table.yaw).toBeCloseTo(-right);
  });

  it("al soltarlo en movimiento sigue un poco y se frena", () => {
    const table = createTurntable();
    table.grab();
    for (let i = 0; i < 12; i++) {
      table.drag(10, 0);
      table.advance(FRAME);
    }
    table.release();
    const released = table.yaw;
    pass(table, 4);
    const stopped = table.yaw;
    expect(stopped).toBeGreaterThan(released + 0.1);
    pass(table, 1);
    expect(table.yaw).toBeCloseTo(stopped, 2);
  });

  it("si el dedo se queda quieto antes de soltar, no sale girando", () => {
    const table = createTurntable();
    table.grab();
    table.drag(120, 0);
    pass(table, 0.6);
    table.release();
    const released = table.yaw;
    pass(table, 2);
    expect(table.yaw).toBeCloseTo(released, 1);
  });

  it("no deja mirar desde abajo de la mesa ni sin haberlo agarrado", () => {
    const table = createTurntable();
    table.drag(50, 50);
    expect([table.yaw, table.lift]).toEqual([0, 0]);
    table.grab();
    table.drag(0, -5000);
    expect(table.lift).toBeGreaterThanOrEqual(-10);
    table.drag(0, 9000);
    expect(table.lift).toBeLessThan(60);
  });
});
