import { describe, expect, it } from "vitest";
import { isStrawIn, MOLD, moveStraw, secondsOf, STRAW_OUT, strawFor, strawSounds, strawStage, type Straw } from "./straw";

const mound = strawFor(STRAW_OUT, "montanita");
/** A tantos segundos de que se empezó a inclinar el mate. */
const at = (seconds: number): Straw => ({ move: "montanita", elapsed: mound.elapsed + seconds });
const seated: Straw = { move: "directo", elapsed: Infinity };

function hear(straw: Straw) {
  const heard: string[] = [];
  let last = straw;
  while (last.elapsed < Infinity) {
    const now = moveStraw(last, 1 / 60);
    heard.push(...strawSounds(last, now).map(({ name }) => name));
    last = now;
  }
  return heard;
}

describe("bombilla", () => {
  it("primero se inclina el mate y recién cuando volvió entra la bombilla", () => {
    expect(strawStage(at(0))).toEqual({ approach: 0, plunge: 0, molding: 0 });
    expect(strawStage(at(MOLD.back[0])).approach).toBe(0);
    expect(MOLD.enter[0]).toBeGreaterThan(MOLD.back[1]);
    expect(strawStage(at(MOLD.enter[0])).plunge).toBe(0);
    expect(strawStage({ move: "montanita", elapsed: Infinity })).toEqual({ approach: 1, plunge: 1, molding: MOLD.seconds });
    expect(isStrawIn(at(MOLD.seconds))).toBe(true);
  });

  it("sin montañita entra derecho y no mueve la yerba", () => {
    const straight = strawFor(STRAW_OUT, "plana");
    expect(straight).toEqual({ move: "directo", elapsed: 0 });
    expect(strawStage({ ...straight, elapsed: 2 }).molding).toBeNull();
    expect(secondsOf("directo")).toBeLessThan(MOLD.seconds);
  });

  it("si ya estaba clavada, sale antes de que se incline el mate", () => {
    const again = strawFor(seated, "montanita");
    expect(strawStage(again)).toEqual({ approach: 1, plunge: 1, molding: null });
    expect(strawStage({ ...again, elapsed: mound.elapsed - 1e-9 }).approach).toBeCloseTo(0);
  });

  it("si se cambia de idea, sigue desde donde está", () => {
    expect(strawFor({ move: "montanita", elapsed: Infinity }, "plana")).toEqual(seated);
    expect(strawFor(at(2), "montanita")).toEqual(at(2));
    for (const straw of [at(1), at(3), at(4.2), { move: "directo", elapsed: 1 } as const, { move: "directo", elapsed: 2 } as const]) {
      const { approach, plunge } = strawStage(straw);
      for (const shape of ["montanita", "plana", null] as const) {
        const next = strawStage(strawFor(straw, shape));
        expect(next.approach).toBeCloseTo(approach);
        expect(next.plunge).toBeCloseTo(plunge);
      }
    }
  });

  it("suena la yerba al deslizarse, con cada golpecito y con la bombilla", () => {
    expect(hear(mound)).toEqual(["deslizar", "barrido", "barrido", "barrido", "bombilla", "barrido"]);
    expect(hear(strawFor(STRAW_OUT, "plana"))).toEqual(["bombilla"]);
    expect(strawSounds(at(3), strawFor(at(3), null))).toEqual([]);
  });
});
