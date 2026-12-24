/**
 * Abrir y cerrar el termo. El tapón se desenrosca de a tramos, como lo gira la muñeca,
 * sale del cuello y se apoya en la mesa; al cerrar hace lo mismo al revés.
 * Los tramos están medidos sobre las grabaciones: lo que se ve y lo que se oye van juntos.
 */
import { crossed, within, type Clock, type Span } from "./timeline";

export type StopperGoal = "afuera" | "puesto";

export interface Stopper extends Clock {
  goal: StopperGoal;
}

export type StopperSound = "desenrosque" | "tapon-sale" | "tapon-apoya" | "enrosque";

interface Script {
  seconds: number;
  /** Cada giro de muñeca: desde y hasta cuándo. */
  twists: readonly Span[];
  /** Viaje entre el cuello y la mesa. */
  travel: Span;
  sounds: readonly { name: StopperSound; at: number }[];
}

const after = (start: number, twists: readonly Span[]) =>
  twists.map(([from, to]): Span => [start + from, start + to]);

export const SCRIPTS: Record<StopperGoal, Script> = {
  afuera: {
    seconds: 3.95,
    twists: after(0.75, [[0.05, 0.4], [0.6, 0.95], [1.15, 1.5], [1.6, 2.1]]),
    travel: [2.95, 3.85],
    sounds: [
      { name: "desenrosque", at: 0.75 },
      { name: "tapon-sale", at: 2.9 },
      { name: "tapon-apoya", at: 3.72 },
    ],
  },
  puesto: {
    seconds: 3.75,
    twists: after(1.5, [[0.05, 0.32], [0.45, 0.75], [0.85, 1.15], [1.25, 1.5], [1.55, 1.95]]),
    travel: [0.5, 1.45],
    sounds: [
      { name: "tapon-apoya", at: 1.34 },
      { name: "enrosque", at: 1.5 },
    ],
  },
};

/** Radianes de todo el recorrido de la rosca. */
const THREAD_TURN = Math.PI * 3.1;
/** Lo que sube en cada vuelta: el paso del hilo modelado en `blender/termo.py`. */
const PITCH = 0.0042;

export const CLOSED: Stopper = { goal: "puesto", elapsed: Infinity };

export const isSettled = ({ goal, elapsed }: Stopper) => elapsed >= SCRIPTS[goal].seconds;
export const isOut = (stopper: Stopper) => stopper.goal === "afuera" && isSettled(stopper);
export const isClosed = (stopper: Stopper) => stopper.goal === "puesto" && isSettled(stopper);

/** Avanza el tapón. Al llegar se queda quieto, y nadie más se entera de que pasa el tiempo. */
export function turnStopper({ goal, elapsed }: Stopper, seconds: number): Stopper {
  const next = { goal, elapsed: elapsed + seconds };
  return isSettled(next) ? { goal, elapsed: Infinity } : next;
}

/** `turn` y `rise`: cuánto lleva desenroscado. `away`: 0 en el cuello, 1 en la mesa. */
export function stopperPose({ goal, elapsed }: Stopper) {
  const { twists, travel } = SCRIPTS[goal];
  const twisted = twists.reduce((sum, twist) => sum + within(elapsed, twist), 0) / twists.length;
  const moved = within(elapsed, travel);
  const loose = goal === "afuera" ? twisted : 1 - twisted;
  return {
    turn: loose * THREAD_TURN,
    rise: (loose * THREAD_TURN * PITCH) / (2 * Math.PI),
    away: goal === "afuera" ? moved : 1 - moved,
  };
}

/** Los sonidos que tocan entre un cuadro y el siguiente. */
export const stopperSounds = (before: Stopper, now: Stopper): StopperSound[] =>
  crossed({ elapsed: before.elapsed, isSame: before.goal === now.goal }, now, SCRIPTS[now.goal].sounds).map(
    ({ name }) => name,
  );
