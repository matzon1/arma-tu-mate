import { Vector3 } from "three";

const GRAVITY = 9.8;
/** Segundos entre gota y gota: juntas forman el hilo. */
const STEP = 1 / 260;
/** Velocidad con la que asoma del pico, hacia abajo. */
const EXIT = 0.22;
export const MAX_PARCELS = 72;

/** Un pedacito de líquido. Cae solo: si el pico se mueve, el que ya salió sigue su camino. */
export interface Parcel {
  at: Vector3;
  speed: Vector3;
  /** Medio ancho al salir, y ahora. */
  width: number;
  radius: number;
  age: number;
  /** Número de orden: las ondas viajan con el agua y no quedan quietas en el aire. */
  serial: number;
}

/** Segundos que tarda en caer `height` metros. */
export const dropTime = (height: number) =>
  (Math.sqrt(EXIT * EXIT + 2 * GRAVITY * Math.max(0.004, height)) - EXIT) / GRAVITY;

const start = new Vector3();

/** Un chorro que nace en el pico, se afina al acelerar y se corta cuando deja de salir. */
export function createStream() {
  /** Del más nuevo, en el pico, al más viejo, abajo. */
  const parcels: Parcel[] = [];
  const spare: Parcel[] = [];
  const lastFrom = new Vector3();
  let pending = 0;
  let serial = 0;
  let isRunning = false;
  let landed = 0;

  const emit = (from: Vector3, to: Vector3, width: number, age: number) => {
    const time = dropTime(from.y - to.y);
    const parcel = spare.pop() ?? {
      at: new Vector3(), speed: new Vector3(), width: 0, radius: 0, age: 0, serial: 0,
    };
    parcel.speed.set((to.x - from.x) / time, -EXIT, (to.z - from.z) / time);
    parcel.at.copy(from);
    parcel.width = width;
    parcel.age = 0;
    parcel.serial = serial++;
    fall(parcel, age);
    parcels.unshift(parcel);
    if (parcels.length > MAX_PARCELS) spare.push(parcels.pop()!);
  };

  return {
    parcels,
    /** De 0 a 1: cuánto hace que está pegando abajo. */
    get landed() {
      return landed;
    },
    /** `width` 0 deja de echar. `depth`: metros que sigue más allá de `to`, si entra en algo. */
    advance(seconds: number, from: Vector3, to: Vector3, width: number, depth = 0) {
      for (const parcel of parcels) fall(parcel, seconds);
      let hasHit = false;
      while (parcels.length > 0 && parcels[parcels.length - 1].at.y <= to.y - depth) {
        spare.push(parcels.pop()!);
        hasHit = true;
      }
      landed = hasHit ? Math.min(1, landed + seconds * 9) : Math.max(0, landed - seconds * 6);

      if (width > 0) {
        if (!isRunning) lastFrom.copy(from);
        pending += seconds;
        const count = Math.floor(pending / STEP);
        for (let i = 1; i <= count; i++) {
          const age = pending - i * STEP;
          start.lerpVectors(from, lastFrom, Math.min(1, age / Math.max(seconds, STEP)));
          emit(start, to, width, age);
        }
        pending -= count * STEP;
      } else pending = 0;
      isRunning = width > 0;
      lastFrom.copy(from);
    },
    clear() {
      spare.push(...parcels.splice(0));
      landed = 0;
      isRunning = false;
      pending = 0;
    },
  };
}

function fall(parcel: Parcel, seconds: number) {
  const { at, speed } = parcel;
  at.x += speed.x * seconds;
  at.y += speed.y * seconds - 0.5 * GRAVITY * seconds * seconds;
  at.z += speed.z * seconds;
  speed.y -= GRAVITY * seconds;
  parcel.age += seconds;
  // Al acelerar se estira, y por eso se afina. Las ondas crecen a medida que cae.
  const thin = Math.sqrt(EXIT / -speed.y);
  const waves = Math.min(0.34, parcel.age * 1.9 * (0.0042 / Math.max(parcel.width, 0.0016)));
  const { serial } = parcel;
  parcel.radius =
    parcel.width * Math.max(0.42, thin) * (1 + waves * (0.6 * Math.sin(serial * 0.83) + 0.4 * Math.sin(serial * 0.31 + 1)));
}
