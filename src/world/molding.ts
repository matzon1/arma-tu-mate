import type { MateId } from "@/domain/catalog";
import { MOLD } from "@/game/straw";
import { linear, within } from "@/game/timeline";
import { innerRadius, levels, VESSELS } from "./geometry/vessels";
import { simulateMound, type Mound } from "./geometry/mound";
import { SEATS } from "./straws";

/** Hasta dónde se inclina el mate, en radianes: con esto la yerba se desliza y no se sale. */
const LEAN = 0.86;
/** Cada golpecito, en radianes y en segundos. */
const KNOCK = { by: 0.075, seconds: 0.26 };

/** De 0 a 1, la sacudida de un golpecito. */
function knockAt(seconds: number) {
  let shake = 0;
  for (const at of MOLD.knocks) {
    const t = linear(seconds, [at, at + KNOCK.seconds]);
    if (t > 0 && t < 1) shake = Math.max(shake, Math.sin(t * Math.PI) ** 2);
  }
  return shake;
}

/** Cómo está el mate en la mano: cuánto se inclina a la izquierda y cuánto se levantó, de 0 a 1. */
export function handAt(seconds: number) {
  const raised = within(seconds, MOLD.lean) - within(seconds, MOLD.back);
  const shake = knockAt(seconds);
  return { lean: LEAN * raised + KNOCK.by * shake, raised, shake };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Por dónde entra la bombilla, hasta dónde empuja y cuánto escarba, en partes del radio de la yerba. */
const ENTRY = { x: 0.5, z: -0.16 };
const PUSH = { x: 0.2, z: -0.12 };
const DEEP = 0.36;
/** Se recuesta para hacer palanca, en radianes. */
const LEVER = 0.2;

/** Radio de la yerba servida, donde se arma la montañita. */
export const yerbaRadius = (id: MateId) =>
  innerRadius(VESSELS[id].inner, levels(VESSELS[id], { yerba: 1, liquid: 0, mound: 0 }).yerba);

/**
 * La bombilla mientras termina la montañita: a qué altura del mate está, a los costados y desde
 * el centro, y de 0 a 1 cuánto entró. Baja por el lado vacío, empuja hacia la yerba y después se
 * recuesta contra el borde.
 */
export function leverAt(seconds: number, id: MateId) {
  const push = within(seconds, MOLD.push);
  const rest = within(seconds, MOLD.rest);
  const radius = yerbaRadius(id);
  return {
    x: mix(mix(ENTRY.x, PUSH.x, push) * radius, SEATS[id].x, rest),
    z: mix(mix(ENTRY.z, PUSH.z, push) * radius, SEATS[id].z, rest),
    depth: 0.6 * within(seconds, MOLD.enter) + 0.4 * within(seconds, MOLD.sink),
    lean: LEVER * Math.sin(Math.PI * push) - 0.1 * (1 - push),
  };
}

const mounds = new Map<MateId, Mound>();
/** La montañita de cada mate. La primera vez la calcula: conviene pedirla mientras carga. */
export function moundOf(id: MateId): Mound {
  let mound = mounds.get(id);
  if (!mound) {
    const radius = yerbaRadius(id);
    mound = simulateMound(radius, MOLD.seconds, (seconds) => {
      const { lean, shake } = handAt(seconds);
      const { x, z, depth } = leverAt(seconds, id);
      // Antes de tocar la yerba no escarba nada; al recostarse vuelve por el hueco que ya hizo.
      const dug = seconds > MOLD.rest[0] ? 0 : Math.min(1, depth / 0.6);
      return { lean, shake, blade: { x, z, y: 0.02 - (0.02 + DEEP * radius) * dug } };
    });
    mounds.set(id, mound);
  }
  return mound;
}
