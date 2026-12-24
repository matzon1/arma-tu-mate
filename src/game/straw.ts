/**
 * El recorrido de la bombilla: viene de la mesa y se clava en la yerba. Para la montañita,
 * primero se inclina el mate y la yerba cae hacia un lado; después la bombilla entra por el
 * otro y la termina de empujar. De estos tiempos salen el movimiento, la forma que toma la
 * yerba y los sonidos.
 */
import { crossed, linear, type Clock, type Span } from "./timeline";

export type StrawMove = "afuera" | "directo" | "montanita";

export interface Straw extends Clock {
  move: StrawMove;
}

export type StrawSound = "deslizar" | "barrido" | "bombilla";

/** La montañita, en segundos desde que el mate se empieza a inclinar. */
export const MOLD = {
  /** Se levanta y se inclina; unos golpecitos; vuelve a la mesa. */
  lean: [0, 1.1] as Span,
  knocks: [1.3, 1.62, 1.94],
  back: [2.2, 3.15] as Span,
  /** La bombilla viene, entra por el lado vacío, empuja la yerba, se clava y se recuesta en el borde. */
  approach: [2.55, 3.8] as Span,
  enter: [3.8, 4.55] as Span,
  push: [4.45, 5.25] as Span,
  sink: [5.05, 5.75] as Span,
  rest: [5.3, 6.05] as Span,
  seconds: 6.05,
} as const;

/** Si ya estaba clavada, lo que tarda en salir antes de inclinar el mate. */
const LEAVE_FIRST = 1.4;

interface Script {
  seconds: number;
  approach: Span;
  plunge: Span;
}

const SCRIPTS: Record<Exclude<StrawMove, "montanita">, Script> = {
  // Sale al revés de como entró, más rápido.
  afuera: { seconds: 1.8, approach: [0, 1.8], plunge: [0, 1.8] },
  directo: { seconds: 2.6, approach: [0, 1.66], plunge: [1.66, 2.6] },
};
export const secondsOf = (move: StrawMove) =>
  move === "montanita" ? LEAVE_FIRST + MOLD.seconds : SCRIPTS[move].seconds;

export const STRAW_OUT: Straw = { move: "afuera", elapsed: Infinity };
export const isStrawIn = ({ move, elapsed }: Straw) => move !== "afuera" && elapsed >= secondsOf(move);

/** Ya clavada, como queda después de armar la yerba así. */
export const settledStraw = (shape: "montanita" | "plana"): Straw => ({
  move: shape === "montanita" ? "montanita" : "directo",
  elapsed: Infinity,
});

export function moveStraw(straw: Straw, seconds: number): Straw {
  const elapsed = straw.elapsed + seconds;
  return { ...straw, elapsed: elapsed >= secondsOf(straw.move) ? Infinity : elapsed };
}

export interface StrawStage {
  /** De 0 a 1: de la mesa hasta la boca del mate. */
  approach: number;
  /** De 0 a 1: cuánto se clavó. */
  plunge: number;
  /** Segundos desde que se empezó a inclinar el mate; `null` si no se está armando la montañita. */
  molding: number | null;
}

/** Qué parte del camino de vuelta hace por el aire; el resto, saliendo de la yerba. */
const DIP = 0.64;
/** `left` va de 1, clavada, a 0, en la mesa. */
const leaving = (left: number): StrawStage => ({
  approach: linear(left, [0, DIP]), plunge: linear(left, [DIP, 1]), molding: null,
});

export function strawStage({ move, elapsed }: Straw): StrawStage {
  if (move === "afuera") return leaving(1 - Math.min(1, elapsed / SCRIPTS.afuera.seconds));
  if (move === "directo") {
    const { approach, plunge } = SCRIPTS.directo;
    return { approach: linear(elapsed, approach), plunge: linear(elapsed, plunge), molding: null };
  }
  if (elapsed < LEAVE_FIRST) return leaving(1 - elapsed / LEAVE_FIRST);
  const molding = Math.min(MOLD.seconds, elapsed - LEAVE_FIRST);
  return {
    approach: linear(molding, MOLD.approach),
    plunge: linear(molding, [MOLD.enter[0], MOLD.sink[1]]),
    molding,
  };
}

/** Cuánto le falta para volver a la mesa, de 0, ya está, a 1, clavada. */
function insideOf(straw: Straw) {
  const { approach, plunge } = strawStage(straw);
  return plunge > 0 ? DIP + (1 - DIP) * plunge : DIP * approach;
}

/** Qué hace la bombilla cuando se elige una forma, según dónde esté. */
export function strawFor(straw: Straw, shape: "montanita" | "plana" | null): Straw {
  const inside = insideOf(straw);
  if (shape === null)
    return straw.move === "afuera" ? straw : { move: "afuera", elapsed: SCRIPTS.afuera.seconds * (1 - inside) };
  if (shape === "montanita")
    return straw.move === "montanita" ? straw : { move: "montanita", elapsed: LEAVE_FIRST * (1 - inside) };
  if (straw.move === "directo") return straw;
  if (isStrawIn(straw)) return settledStraw("plana");
  // Sigue desde donde estaba, por el aire o entrando.
  const { approach, plunge } = strawStage(straw);
  const [from, to] = plunge > 0 ? SCRIPTS.directo.plunge : SCRIPTS.directo.approach;
  return { move: "directo", elapsed: from + (to - from) * (plunge > 0 ? plunge : approach) };
}

const MOLD_SOUNDS = [
  { name: "deslizar" as const, at: 0.42, rate: 1 },
  ...MOLD.knocks.map((at, i) => ({ name: "barrido" as const, at: at + 0.05, rate: [0.9, 1, 0.94][i] })),
  { name: "bombilla" as const, at: MOLD.enter[0], rate: 1 },
  { name: "barrido" as const, at: MOLD.push[0] + 0.1, rate: 0.86 },
].map((sound) => ({ ...sound, at: sound.at + LEAVE_FIRST }));
const STRAIGHT_SOUNDS = [{ name: "bombilla" as const, at: SCRIPTS.directo.plunge[0], rate: 1 }];

/** Los sonidos que tocan entre un cuadro y el siguiente. */
export function strawSounds(before: Straw, now: Straw): { name: StrawSound; rate: number }[] {
  if (now.move === "afuera") return [];
  const last = { elapsed: before.elapsed, isSame: before.move === now.move };
  return crossed(last, now, now.move === "montanita" ? MOLD_SOUNDS : STRAIGHT_SOUNDS);
}
