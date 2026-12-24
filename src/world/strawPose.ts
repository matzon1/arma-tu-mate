import { Matrix4, MathUtils, Mesh, Quaternion, Vector3, type Object3D } from "three";
import type { MateId } from "@/domain/catalog";
import { MOLD, strawStage, type Straw } from "@/game/straw";
import { TABLE_Y } from "./layout";
import { leverAt } from "./molding";
import { SEATS, STRAWS, wayIn, type StrawShape } from "./straws";

const { degToRad, lerp, smootherstep, smoothstep } = MathUtils;

/** Altura a la que se la muestra: gire como gire, no toca la mesa. */
export const stageHeight = (id: MateId) => STRAWS[id].reach + 0.014;
const LYING_YAW = -0.16;
/** Del centro del mate al medio de la bombilla: adelante, sin taparlo. */
export const BESIDE = { x: 0.012, z: 0.092 };

const middle = ({ tip, mouth }: StrawShape) =>
  new Vector3((tip[0] + mouth[0]) / 2, (tip[1] + mouth[1]) / 2, 0);
const slant = ({ tip, mouth }: StrawShape) => Math.atan2(mouth[1] - tip[1], mouth[0] - tip[0]);

/** De costado sobre la mesa: el codo hacia atrás y la boquilla hacia quien mira. */
function lyingMatrix(shape: StrawShape) {
  const { tip, mouth, low, high } = shape;
  const length = Math.hypot(mouth[0] - tip[0], mouth[1] - tip[1]);
  const { x, y } = middle(shape);
  return new Matrix4()
    .makeRotationY(LYING_YAW)
    .multiply(new Matrix4().makeTranslation(0, (low + high) / 2, 0))
    .multiply(new Matrix4().makeRotationZ(-Math.asin((low - high) / length)))
    .multiply(new Matrix4().makeRotationX(-Math.PI / 2))
    .multiply(new Matrix4().makeRotationZ(-slant(shape)))
    .multiply(new Matrix4().makeTranslation(-x, -y, 0));
}

export interface StrawPose {
  /** Si viene, va o está clavada en la yerba. */
  straw: Straw;
  /** 0 en la mesa, 1 levantada para mirarla de cerca. */
  shown: number;
  /** Dónde se la muestra. */
  stage: Vector3;
  /** Giro con el dedo: radianes a los costados y grados hacia arriba. */
  yaw: number;
  lift: number;
}

const none = new Vector3();
const one = new Vector3(1, 1, 1);
const seatAt = new Vector3();
const seatTurn = new Quaternion();
const at = new Vector3();
const turn = new Quaternion();
const twist = new Quaternion();
const lastAt = new Vector3();
const lastTurn = new Quaternion();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** Metros que se aleja por el mismo caño, para bajar sin tocar el borde. */
const CLEARANCE = 0.135;
/** Al empujar, el filtro va de frente contra la yerba y después se acomoda. */
const FACING = -0.95;
/** Viene más acostada, y se endereza al llegar. */
const APPROACH = -0.5;

/** El empuje: dos envíones, porque la yerba frena. */
export const pushed = (t: number) => 0.52 * smoothstep(t, 0, 0.42) + 0.48 * smoothstep(t, 0.5, 1);

/** Los puntos más salidos del modelo en cada dirección: con ellos se sabe qué toca la mesa. */
function outline(straw: Object3D) {
  straw.updateWorldMatrix(true, true);
  const toLocal = straw.matrixWorld.clone().invert();
  const points: Vector3[] = [];
  straw.traverse((child) => {
    if (!(child instanceof Mesh) || child.material.colorWrite === false) return;
    const { position } = child.geometry.attributes;
    const matrix = toLocal.clone().multiply(child.matrixWorld);
    for (let i = 0; i < position.count; i++)
      points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix));
  });
  const extremes = new Set<Vector3>();
  const direction = new Vector3();
  const DIRECTIONS = 260;
  for (let i = 0; i < DIRECTIONS && points.length > 0; i++) {
    // Direcciones repartidas parejo en la esfera.
    const y = 1 - (2 * (i + 0.5)) / DIRECTIONS;
    const angle = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    direction.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    let farthest = points[0];
    let best = -Infinity;
    for (const point of points) {
      const distance = point.dot(direction);
      if (distance > best) [best, farthest] = [distance, point];
    }
    extremes.add(farthest);
  }
  return [...extremes];
}

/** Mueve la bombilla entre la mesa, la mano y el mate. */
export function createStrawPose(id: MateId) {
  const shape = STRAWS[id];
  const restAt = new Vector3();
  const restTurn = new Quaternion();
  lyingMatrix(shape).decompose(restAt, restTurn, none);
  const stem = new Vector3(...shape.stem, 0).normalize();
  const tip = new Vector3(...shape.tip, 0);
  const center = middle(shape);
  /** Lo que queda por entrar cuando el filtro toca la yerba. */
  const touch = -shape.tip[1];
  let edge: Vector3[] = [];
  /** Nunca atraviesa la mesa: si algún punto queda abajo, sube lo justo. */
  const keepAbove = (straw: Object3D) => {
    if (edge.length === 0) edge = outline(straw);
    let lowest = Infinity;
    for (const point of edge) lowest = Math.min(lowest, none.copy(point).applyQuaternion(straw.quaternion).y);
    straw.position.y = Math.max(straw.position.y, TABLE_Y + 0.0003 - lowest);
  };
  /** Casi parada, con un poco de caída: así se ve todo el largo. */
  const standing = new Quaternion().setFromAxisAngle(Z, (Math.PI / 2 - slant(shape)) * 0.72);

  /**
   * Pose sobre el mate: `gap` metros afuera, `lean` más parada, `spin` girada en su eje y `aside`
   * metros despegada del borde.
   */
  const overMate = (gap: number, lean: number, spin: number, aside = 0) => {
    turn.copy(seatTurn).multiply(twist.setFromAxisAngle(Z, lean)).multiply(twist.setFromAxisAngle(stem, spin));
    // Se inclina alrededor del filtro, que es lo que apunta a la yerba.
    at.copy(tip).applyQuaternion(turn).negate();
    at.add(none.copy(tip).addScaledVector(stem, gap).applyQuaternion(seatTurn)).add(seatAt);
    at.addScaledVector(none.copy(X).applyQuaternion(seatTurn), -aside);
  };

  /** Terminando la montañita: entra por el lado vacío, empuja hacia la yerba, se clava y se recuesta. */
  const levering = (seconds: number) => {
    const { x, z, depth, lean } = leverAt(seconds, id);
    overMate(touch * (1 - depth), 0, FACING * (1 - smootherstep(seconds, MOLD.push[0], MOLD.sink[1])));
    // La muñeca la inclina hacia la montañita, sin mover el lugar por donde entra en la yerba.
    twist.setFromAxisAngle(Z, lean);
    at.sub(seatAt).applyQuaternion(twist).add(seatAt);
    turn.premultiply(twist);
    at.x += x - SEATS[id].x;
    at.z += z - SEATS[id].z;
  };

  /** Clavándose: la yerba ofrece resistencia y entra a empujones, moviéndola un poco para que ceda. */
  const plunging = (t: number) => {
    const easing = 1 - t;
    const { aside, upright } = wayIn(t, id);
    overMate(
      touch * (1 - pushed(t)),
      upright + (1 - Math.cos(t * Math.PI * 4)) * 0.022 * easing,
      Math.sin(t * Math.PI * 3) * 0.3 * easing,
      aside,
    );
  };

  return (straw: Object3D, seat: Object3D, mate: Vector3, pose: StrawPose) => {
    seat.updateWorldMatrix(true, false);
    seat.matrixWorld.decompose(seatAt, seatTurn, one);
    const { approach, plunge, molding } = strawStage(pose.straw);
    if (plunge > 0) {
      if (molding === null) plunging(plunge);
      else levering(molding);
      straw.position.copy(at);
      straw.quaternion.copy(turn);
      return;
    }

    straw.position.set(restAt.x + mate.x + BESIDE.x, restAt.y + TABLE_Y, restAt.z + mate.z + BESIDE.z);
    straw.quaternion.copy(restTurn);
    if (approach > 0) {
      // Se levanta de la boquilla, cruza por arriba y se endereza sobre la boca.
      const settle = smootherstep(approach, 0.62, 1);
      const { aside, upright } = wayIn(0, id);
      overMate(
        lerp(CLEARANCE, touch, settle),
        APPROACH * (1 - smoothstep(approach, 0.45, 0.95)) + upright * settle,
        0,
        aside,
      );
      if (molding !== null) {
        lastAt.copy(at);
        lastTurn.copy(turn);
        levering(MOLD.enter[0]);
        at.lerpVectors(lastAt, at, settle);
        turn.slerp(lastTurn, 1 - settle);
      }
      const carry = smootherstep(approach, 0.06, 0.74);
      straw.position.lerp(at, carry);
      straw.position.y += Math.sin(Math.min(1, approach / 0.74) * Math.PI) * 0.045;
      straw.quaternion.slerp(turn, smootherstep(approach, 0, 0.7));
    } else if (pose.shown > 0) raise(straw, pose);
    keepAbove(straw);
  };

  /** La levanta de la mesa y la deja girar delante de quien mira. */
  function raise(straw: Object3D, pose: StrawPose) {
    turn
      .setFromAxisAngle(X, degToRad(pose.lift))
      .multiply(twist.setFromAxisAngle(Y, pose.yaw))
      .multiply(standing);
    at.copy(center).applyQuaternion(turn).negate().add(pose.stage);
    straw.position.lerp(at, pose.shown);
    straw.quaternion.slerp(turn, pose.shown);
  }
}

/**
 * Lo que la bombilla le hace a la yerba: dónde la toca, cuánto la hunde y por dónde va la
 * montañita, si la hay.
 */
export function strawTrace(straw: Straw, id: MateId) {
  const { plunge, molding } = strawStage(straw);
  const { turn, ...seat } = SEATS[id];
  const { aside } = wayIn(plunge, id);
  const { x, z } =
    molding === null
      ? { x: seat.x - Math.cos(turn) * aside, z: seat.z + Math.sin(turn) * aside }
      : leverAt(molding, id);
  return { x, z, dig: smoothstep(plunge, 0, 0.8), mound: molding === null ? 0 : 1, molding: molding ?? 0 };
}
