import { describe, expect, it } from "vitest";
import { BACKSTAGE, CORD_EXIT, PASTRIES, TABLE_Y, WORK } from "../layout";
import { cordCurve } from "./cord";

describe.each([["en uso", WORK.kettle], ["guardada", BACKSTAGE.kettle]] as const)("cable con la pava %s", (_, base) => {
  const points = cordCurve(base, CORD_EXIT).getSpacedPoints(200);

  it("sale de la base, no atraviesa la mesa y cae por atrás", () => {
    expect(Math.hypot(points[0].x - base[0], points[0].z - base[2])).toBeLessThan(0.081);
    for (const { y, z } of points) if (z > CORD_EXIT[2]) expect(y).toBeGreaterThan(TABLE_Y + 0.002);
    expect(points.at(-1)!.y).toBeLessThan(TABLE_Y - 0.2);
  });

  it("no pasa por abajo de la pava ni del plato, ni toca la frutera", () => {
    for (const { x, z } of points.slice(20)) {
      expect(Math.hypot(x - base[0], z - base[2])).toBeGreaterThan(0.082);
      expect(Math.hypot(x - PASTRIES[0], z - PASTRIES[2])).toBeGreaterThan(0.12);
      expect(Math.hypot(x - 0.565, z + 0.245)).toBeGreaterThan(0.115);
    }
  });
});
