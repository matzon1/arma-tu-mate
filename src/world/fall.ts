/**
 * Caída de la yerba. Cada hojita sale del pico en su momento y desde ahí sigue su propio camino:
 * que el mate se llene o que el paquete se mueva no cambia por dónde van las que ya salieron.
 * El recorrido se calcula en la placa de video (`materials/falling.ts`); acá están las medidas y
 * la memoria de lo que fue haciendo el pico.
 */
export const FALL = {
  /** Más suave que la de verdad: son hojitas livianas, y así se las puede seguir con la vista. */
  gravity: 4.2,
  /** Velocidad al soltarse del pico, en metros por segundo. */
  exit: { x: 0.15, y: -0.17 },
  /** Antes resbala por el papel. */
  slide: { seconds: 0.3, meters: 0.034 },
  /** Al llegar se acomoda y se pierde entre las demás. */
  rest: 0.34,
  /** Cada cuánto vuelve a salir la misma hojita: más que cualquier caída. */
  period: 1,
};

/** Segundos que tarda en caer `drop` metros si sale bajando a `speed`. */
export const fallTime = (drop: number, speed: number) =>
  (Math.sqrt(speed * speed + 2 * FALL.gravity * Math.max(drop, 0)) - speed) / FALL.gravity;

/** Lo que vive una hojita, de que asoma a que se pierde de vista. */
export const lifeOf = (drop: number) =>
  FALL.slide.seconds + fallTime(drop, -FALL.exit.y * 0.88) + FALL.rest;

/** El chorro nunca es del todo parejo: respira. */
export const breath = (time: number) => 0.87 + 0.09 * Math.sin(time * 4.3) + 0.04 * Math.sin(time * 9.1 + 1);

/** Cuántos momentos se recuerdan, y cada cuánto. */
export const TRAIL = { samples: 30, step: 0.04 };

/**
 * Dónde estuvo el pico y cuánta yerba salía, hacia atrás en el tiempo. Cada momento ocupa cuatro
 * números: x, y, z y caudal. El primero es el actual; el segundo, de hace `since` segundos; y los
 * demás, cada `TRAIL.step`.
 */
export function createTrail() {
  const data = new Float32Array(TRAIL.samples * 4);
  const trail = {
    data,
    since: 0,
    /** `quiet`: segundos desde que dejó de salir. */
    quiet: Infinity,
    advance(seconds: number, { x, y, z }: { x: number; y: number; z: number }, flow: number) {
      trail.since += seconds;
      while (trail.since >= TRAIL.step) {
        trail.since -= TRAIL.step;
        data.copyWithin(4, 0, data.length - 4);
      }
      data.set([x, y, z, flow]);
      trail.quiet = flow > 0.004 ? 0 : trail.quiet + seconds;
    },
    /** Cuánta salía hace `age` segundos. En la placa de video se lee igual. */
    flowAt(age: number) {
      const flow = (i: number) => data[Math.min(TRAIL.samples - 1, i) * 4 + 3];
      if (age < trail.since) return flow(0) + ((flow(1) - flow(0)) * age) / trail.since;
      const at = (age - trail.since) / TRAIL.step;
      const i = Math.floor(at);
      return flow(i + 1) + (flow(i + 2) - flow(i + 1)) * (at - i);
    },
  };
  return trail;
}
