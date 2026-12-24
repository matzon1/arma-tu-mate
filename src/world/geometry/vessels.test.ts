import { describe, expect, it } from "vitest";
import { MATES } from "@/domain/catalog";
import { BRIM } from "@/domain/session";
import { innerRadius, levels, radiusTable, VESSELS } from "./vessels";

describe("tabla de radios", () => {
  it.each(MATES.map(({ id }) => id))("%s: da lo mismo que buscarlo en el perfil", (id) => {
    const { inner, mouthY, floorY } = VESSELS[id];
    const radiusAt = radiusTable(inner);
    for (let share = 0.1; share <= 1; share += 0.013) {
      const y = floorY + share * (mouthY - floorY);
      expect(Math.abs(radiusAt(y) - innerRadius(inner, y))).toBeLessThan(0.0001);
    }
    expect(radiusAt(mouthY + 0.01)).toBeCloseTo(innerRadius(inner, mouthY), 6);
    expect(radiusAt(floorY - 0.001)).toBe(0);
  });
});

describe("niveles del mate", () => {
  const share = (y: number, { mouthY, floorY }: { mouthY: number; floorY: number }) =>
    (y - floorY) / (mouthY - floorY);

  it.each(["argentino", "camionero"] as const)("%s: la yerba llega a tres cuartos", (id) => {
    const { yerba } = levels(VESSELS[id], { yerba: 1, liquid: 0, mound: 0 });
    expect(share(yerba, VESSELS[id])).toBeCloseTo(0.75, 2);
  });

  it.each(MATES.map(({ id }) => id))("%s: lleno de agua no se acerca al borde", (id) => {
    for (const mound of [0, 1]) {
      const { liquid } = levels(VESSELS[id], { yerba: 1, liquid: 1, mound });
      expect(share(liquid, VESSELS[id])).toBeLessThan(0.8);
    }
  });

  it.each(MATES.map(({ id }) => id))("%s: pasado de agua, llega al ras y no más", (id) => {
    const spec = VESSELS[id];
    const at = (liquid: number) => levels(spec, { yerba: 1, liquid, mound: 0 }).liquid;
    expect(at(1.2)).toBeGreaterThan(at(1));
    expect(at(BRIM)).toBeLessThan(spec.mouthY);
    expect(at(BRIM)).toBeGreaterThan(spec.mouthY - 0.002);
  });

  it("el jugo queda entre la yerba del tereré, no encima", () => {
    for (const poured of [0.1, 0.5, 1]) {
      const { yerba, liquid } = levels(VESSELS.terere, { yerba: 1, liquid: poured, mound: 0 });
      expect(liquid).toBeLessThanOrEqual(yerba + 1e-9);
    }
  });

  it.each(["argentino", "camionero"] as const)("%s: con montañita queda yerba seca arriba del agua y todo entra", (id) => {
    const spec = VESSELS[id];
    const { yerba, liquid } = levels(spec, { yerba: 1, liquid: 1, mound: 1 });
    const { rise, drop } = spec.mound!;
    expect(yerba + rise).toBeGreaterThan(liquid + 0.01);
    expect(yerba - drop).toBeLessThan(liquid);
    expect(yerba + rise).toBeLessThan(spec.mouthY);
  });
});
