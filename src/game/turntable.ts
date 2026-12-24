import type { Subject } from "./types";

/** Radianes por píxel arrastrado. */
const TURN = 0.0095;
const FRICTION = 2.4;
const PUSH = 2.6;
/** Grados que sube o baja una flecha del teclado. */
const NOD = 14;

interface Freedom {
  /** Grados de altura por píxel, y hasta dónde llega. */
  lift: number;
  range: readonly [number, number];
}

/**
 * Giro de lo que se está mirando de cerca. Cambia en cada cuadro, así que vive
 * fuera de React: la escena lo lee cuando dibuja.
 */
export function createTurntable({ lift: perPixel, range }: Freedom = { lift: 0.16, range: [-10, 46] }) {
  let yaw = 0;
  let lift = 0;
  /** Radianes por segundo: al soltarlo sigue girando y se frena solo. */
  let spin = 0;
  let isHeld = false;
  let dragged = 0;
  const raise = (degrees: number) => {
    lift = Math.min(range[1], Math.max(range[0], lift + degrees));
  };

  return {
    get yaw() {
      return yaw;
    },
    get lift() {
      return lift;
    },
    reset() {
      yaw = lift = spin = dragged = 0;
      isHeld = false;
    },
    grab() {
      isHeld = true;
      spin = dragged = 0;
    },
    drag(dx: number, dy: number) {
      if (!isHeld) return;
      yaw += dx * TURN;
      dragged += dx * TURN;
      raise(dy * perPixel);
    },
    release() {
      isHeld = false;
    },
    /** Un empujoncito, para botones y teclado: 1 a la derecha, -1 a la izquierda. */
    push(direction: 1 | -1) {
      spin = direction * PUSH;
    },
    /** Lo mismo hacia arriba o hacia abajo. */
    nod(direction: 1 | -1) {
      raise(direction * NOD);
    },
    advance(seconds: number) {
      if (seconds <= 0) return;
      if (isHeld) {
        // Promedia: si el dedo se queda quieto antes de soltar, no sale disparado.
        spin += (dragged / seconds - spin) * Math.min(1, seconds * 18);
        dragged = 0;
        return;
      }
      yaw += spin * seconds;
      spin *= Math.exp(-FRICTION * seconds);
    },
  };
}

export type Turntable = ReturnType<typeof createTurntable>;

/** El mate se queda parado y sube la cámara; la bombilla se da vuelta entera en el aire. */
export const turntables: Record<Subject, Turntable> = {
  mate: createTurntable(),
  bombilla: createTurntable({ lift: 0.42, range: [-85, 85] }),
};
