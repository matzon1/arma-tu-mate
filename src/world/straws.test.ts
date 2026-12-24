import { Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { MATES } from "@/domain/catalog";
import { secondsOf, STRAW_OUT, type StrawMove } from "@/game/straw";
import { innerRadius, levels, VESSELS } from "./geometry/vessels";
import { handAt } from "./molding";
import { createStrawPose } from "./strawPose";
import { crossingOf, SEATS, STRAWS } from "./straws";

const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

describe.each(MATES.map(({ id }) => id))("bombilla en %s", (id) => {
  const shape = STRAWS[id];
  const spec = VESSELS[id];
  const seat = SEATS[id];
  const level = levels(spec, { yerba: 1, liquid: 0, mound: 0 }).yerba;

  /** El mate, inclinado como en la mano, con el lugar de la bombilla adentro. */
  function build() {
    const mate = new Object3D();
    const place = new Object3D();
    place.position.set(seat.x, level, seat.z);
    place.quaternion.setFromAxisAngle(Y, seat.turn);
    place.rotateZ(seat.lean);
    const model = new Object3D();
    model.position.set(...seat.model);
    place.add(model);
    mate.add(place);
    return { mate, model };
  }

  /** Cuánto aire queda entre la bombilla y la pared, en metros: negativo si la atraviesa. */
  function clearance(straw: Object3D, mate: Object3D) {
    mate.updateMatrixWorld(true);
    straw.updateMatrixWorld(true);
    const stem = new Vector3(shape.stem[0], shape.stem[1], 0).normalize();
    let least = Infinity;
    for (let along = 0; along < 0.115; along += 0.0015) {
      // El filtro es ancho y chato; más arriba, un caño.
      const isFilter = along < 0.018;
      for (const side of isFilter ? [-0.72, 0.72] : [0]) {
        const point = new Vector3(shape.tip[0], shape.tip[1], side * shape.low).addScaledVector(stem, along);
        mate.worldToLocal(straw.localToWorld(point));
        if (point.y > spec.mouthY || point.y < spec.floorY + 0.001) continue;
        const thick = isFilter ? 0.003 : shape.tube;
        least = Math.min(least, innerRadius(spec.inner, point.y) - Math.hypot(point.x, point.z) - thick);
      }
    }
    return least;
  }

  it("queda pegada al borde, sin atravesarlo", () => {
    const { mate, model } = build();
    const least = clearance(model, mate);
    expect(least).toBeGreaterThan(-0.0004);
    expect(least).toBeLessThan(0.0012);
    // Del lado contrario a la montañita, que va hacia -x.
    expect(seat.x).toBeGreaterThan(0.01);
    expect(Math.hypot(seat.x, seat.z)).toBeGreaterThan(innerRadius(spec.inner, level) * 0.6);
    expect(crossingOf(shape)).toBeGreaterThan(0);
  });

  const moves: StrawMove[] = id === "terere" ? ["directo", "afuera"] : ["directo", "afuera", "montanita"];
  it.each(moves)("no atraviesa el mate mientras se mueve: %s", (move) => {
    const { mate, model } = build();
    const place = createStrawPose(id);
    const straw = new Object3D();
    const pose = { shown: 0, stage: new Vector3(), yaw: 0, lift: 0 };
    let last: Vector3 | null = null;
    let pace = 0;
    for (let elapsed = 0; elapsed <= secondsOf(move); elapsed += 1 / 60) {
      const molding = move === "montanita" ? Math.max(0, elapsed - (secondsOf(move) - 6.05)) : 0;
      mate.quaternion.setFromAxisAngle(Z, handAt(molding).lean);
      place(straw, model, new Vector3(), { ...pose, straw: { ...STRAW_OUT, move, elapsed } });
      expect(clearance(straw, mate), `a los ${elapsed.toFixed(2)} s`).toBeGreaterThan(-0.0015);
      // Tampoco pega saltos: arranca y frena de a poco.
      const next: number = last ? straw.position.distanceTo(last) : 0;
      expect(Math.abs(next - pace), `salto a los ${elapsed.toFixed(2)} s`).toBeLessThan(0.004);
      pace = next;
      last = straw.position.clone();
    }
  });
});
