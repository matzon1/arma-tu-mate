import { describe, expect, it } from "vitest";
import { MOLD } from "@/game/straw";
import { VESSELS } from "./geometry/vessels";
import { handAt, leverAt, moundOf, yerbaRadius } from "./molding";

describe.each(["argentino", "camionero"] as const)("montañita en el mate %s", (id) => {
  const spec = VESSELS[id];
  const mound = moundOf(id);
  const radius = yerbaRadius(id);
  const level = spec.floorY + (spec.mouthY - spec.floorY) * spec.fill.yerba;

  /** Promedia el alto de la yerba en una franja, en partes del radio. */
  function average(from: number, to: number) {
    let [sum, count] = [0, 0];
    for (let u = -1; u <= 1; u += 0.04) {
      for (let v = -1; v <= 1; v += 0.04) {
        if (Math.hypot(u, v) > 0.94 || u < from || u > to) continue;
        sum += mound.height(u * radius, v * radius);
        count++;
      }
    }
    return sum / count;
  }

  it("arranca pareja y al inclinar el mate la yerba cae a la izquierda", () => {
    mound.at(0);
    expect(average(-1, 1)).toBeCloseTo(0, 6);
    mound.at(MOLD.back[1]);
    expect(average(-0.9, -0.5)).toBeGreaterThan(0.005);
    expect(average(0.5, 0.9)).toBeLessThan(-0.005);
  });

  it("la bombilla la termina: más empinada, con lugar para el agua a la derecha", () => {
    mound.at(MOLD.back[1]);
    const before = average(0.1, 0.7);
    mound.at(MOLD.seconds);
    expect(average(0.1, 0.7)).toBeLessThan(before - 0.0015);
    expect(average(-0.9, -0.4)).toBeGreaterThan(0.006);
  });

  it("no aparece ni desaparece yerba", () => {
    for (let time = 0; time <= MOLD.seconds; time += 0.4) {
      mound.at(time);
      expect(Math.abs(average(-1, 1))).toBeLessThan(0.0015);
    }
  });

  it("no se sale del mate en ningún momento", () => {
    for (let time = 0; time <= MOLD.seconds; time += 0.1) {
      mound.at(time);
      for (let turn = 0; turn < 24; turn++) {
        const angle = (turn / 24) * Math.PI * 2;
        for (const share of [0.5, 0.9])
          expect(level + mound.height(Math.cos(angle) * share * radius, Math.sin(angle) * share * radius)).toBeLessThan(spec.mouthY - 0.002);
      }
    }
  });

  it("la bombilla entra con el mate derecho y no toca la pared", () => {
    expect(handAt(MOLD.enter[0])).toMatchObject({ lean: 0, raised: 0 });
    for (let time: number = MOLD.enter[0]; time <= MOLD.seconds; time += 0.05) {
      const { x, z } = leverAt(time, id);
      expect(Math.hypot(x, z)).toBeLessThan(radius * 0.9);
    }
    expect(leverAt(MOLD.seconds, id).depth).toBe(1);
  });
});
