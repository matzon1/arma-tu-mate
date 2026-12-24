import { describe, expect, it } from "vitest";
import { CLOSED, isClosed, isOut, SCRIPTS, stopperPose, stopperSounds, type StopperGoal } from "./stopper";

const at = (goal: StopperGoal, elapsed: number) => stopperPose({ goal, elapsed });

describe("tapón del termo", () => {
  it("primero se desenrosca y recién después sale del cuello", () => {
    const { twists, travel, seconds } = SCRIPTS.afuera;
    expect(at("afuera", 0)).toEqual({ turn: 0, rise: 0, away: 0 });
    const half = at("afuera", twists[1][1]);
    expect(half.turn).toBeGreaterThan(Math.PI);
    expect(half.away).toBe(0);
    const loose = at("afuera", travel[0]);
    // Sube un paso de rosca por vuelta: 4,2 mm.
    expect(loose.rise).toBeCloseTo((loose.turn / (2 * Math.PI)) * 0.0042);
    expect(loose.away).toBe(0);
    expect(at("afuera", seconds).away).toBe(1);
  });

  it("al cerrar vuelve al cuello antes de enroscar, y termina como estaba", () => {
    const { twists, travel, seconds } = SCRIPTS.puesto;
    expect(at("puesto", 0)).toEqual(at("afuera", SCRIPTS.afuera.seconds));
    expect(travel[1]).toBeLessThan(twists[0][0]);
    expect(at("puesto", seconds)).toEqual({ turn: 0, rise: 0, away: 0 });
  });

  it("entre un giro de muñeca y el otro, se queda quieto", () => {
    const [first, second] = SCRIPTS.afuera.twists;
    expect(at("afuera", first[1]).turn).toBe(at("afuera", second[0]).turn);
  });

  it("cada sonido suena una sola vez, en su momento", () => {
    const heard: string[] = [];
    let last = CLOSED;
    for (let elapsed = 0; elapsed < 5; elapsed += 1 / 60) {
      const now = { goal: "afuera" as const, elapsed };
      heard.push(...stopperSounds(last, now));
      last = now;
    }
    expect(heard).toEqual(["desenrosque", "tapon-sale", "tapon-apoya"]);
    expect(stopperSounds(last, CLOSED)).toEqual([]);
  });

  it("distingue abierto, cerrado y a mitad de camino", () => {
    expect(isClosed(CLOSED)).toBe(true);
    expect(isOut({ goal: "afuera", elapsed: 1 })).toBe(false);
    expect(isOut({ goal: "afuera", elapsed: 9 })).toBe(true);
    expect(isClosed({ goal: "afuera", elapsed: 9 })).toBe(false);
  });
});
