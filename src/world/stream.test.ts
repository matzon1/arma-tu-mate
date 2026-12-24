import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createStream, dropTime, MAX_PARCELS } from "./stream";

const from = new Vector3(0.1, 0.2, 0);
const to = new Vector3(0.06, 0.1, 0.01);
const run = (stream: ReturnType<typeof createStream>, seconds: number, width: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) stream.advance(1 / 60, from, to, width);
};

describe("chorro", () => {
  it("la punta cae de a poco y pega donde se apunta", () => {
    const stream = createStream();
    run(stream, dropTime(0.1) * 0.5, 0.004);
    expect(stream.parcels.at(-1)!.at.y).toBeGreaterThan(to.y + 0.02);
    expect(stream.landed).toBe(0);
    run(stream, 0.5, 0.004);
    const lowest = stream.parcels.at(-1)!.at;
    expect(lowest.y).toBeLessThan(to.y + 0.012);
    expect(lowest.x).toBeCloseTo(to.x, 2);
    expect(stream.landed).toBe(1);
  });

  it("se afina mientras cae", () => {
    const stream = createStream();
    run(stream, 0.5, 0.004);
    const mean = (part: typeof stream.parcels) => part.reduce((sum, p) => sum + p.radius, 0) / part.length;
    const third = Math.floor(stream.parcels.length / 3);
    expect(mean(stream.parcels.slice(-third))).toBeLessThan(mean(stream.parcels.slice(0, third)) * 0.85);
  });

  it("al cortarse, lo que ya salió termina de caer", () => {
    const stream = createStream();
    run(stream, 0.5, 0.004);
    stream.advance(1 / 60, from, to, 0);
    expect(stream.parcels.length).toBeGreaterThan(3);
    expect(stream.parcels[0].at.y).toBeLessThan(from.y);
    run(stream, dropTime(0.1) + 0.05, 0);
    expect(stream.parcels).toHaveLength(0);
  });

  it("nunca guarda más de lo que se puede dibujar", () => {
    const stream = createStream();
    const far = new Vector3(0, -3, 0);
    for (let i = 0; i < 200; i++) stream.advance(1 / 60, from, far, 0.004);
    expect(stream.parcels.length).toBeLessThanOrEqual(MAX_PARCELS);
  });
});
