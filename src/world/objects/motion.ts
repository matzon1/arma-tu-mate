import { MathUtils, type Object3D } from "three";

/** Lleva un objeto hacia una pose con inercia suave. */
export function easeTo(
  object: Object3D,
  position: readonly [number, number, number],
  rotation: readonly [number, number, number],
  speed: number,
  delta: number,
) {
  const { damp } = MathUtils;
  object.position.set(
    damp(object.position.x, position[0], speed, delta),
    damp(object.position.y, position[1], speed, delta),
    damp(object.position.z, position[2], speed, delta),
  );
  object.rotation.set(
    damp(object.rotation.x, rotation[0], speed, delta),
    damp(object.rotation.y, rotation[1], speed, delta),
    damp(object.rotation.z, rotation[2], speed, delta),
  );
}
