import { describe, expect, it } from "vitest";
import { createTiltedFill } from "./tiltedFill";
import type { ProfilePoint } from "./vessels";

const CYLINDER: readonly ProfilePoint[] = [[0.05, 0.2], [0.05, 0], [0, 0]];
const fill = createTiltedFill(CYLINDER, 0);

describe("líquido en un recipiente volcado", () => {
  it("parado, la superficie está donde se pide", () => {
    expect(fill.pour(0.1, 0).y).toBeCloseTo(0.1, 4);
  });

  it("volcado, sigue horizontal: sube de un lado y baja del otro", () => {
    const angle = 0.6;
    fill.pour(0.1, angle);
    const { position } = fill.geometry.attributes;
    const world = (i: number) => position.getX(i) * Math.sin(angle) + position.getY(i) * Math.cos(angle);
    // El último anillo de la pared es el borde de la superficie.
    const edge = 25 * 97;
    const heights = Array.from({ length: 96 }, (_, s) => world(edge + s));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1e-4);
    expect(position.getY(edge + 48)).toBeGreaterThan(position.getY(edge) + 0.05);
  });

  it("no gana ni pierde jugo al volcarse", () => {
    // En un cilindro, mientras no toque el fondo ni el borde, el medio no cambia de altura.
    expect(fill.pour(0.1, 0.5).y).toBeCloseTo(0.1, 2);
  });
});
