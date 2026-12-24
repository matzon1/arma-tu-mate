/**
 * La montañita, simulada: al inclinar el mate la yerba se desliza hacia el lado de abajo; después
 * la bombilla la empuja, se amontona adelante y se desmorona donde queda demasiado empinada. Se
 * calcula una sola vez por mate y se guarda cuadro por cuadro; el juego solo la recorre.
 *
 * Todo va en metros desde el centro de la yerba pareja, con la montañita hacia -x.
 */

interface Blade {
  x: number;
  y: number;
  z: number;
}

/** Lo que se le hace a la yerba en un momento dado. */
export interface Handling {
  /** Cuánto está inclinado el mate hacia -x, en radianes. */
  lean: number;
  /** De 0 a 1: sacudida, la yerba se sostiene menos. */
  shake: number;
  /** Por dónde pasa la bombilla. */
  blade: Blade;
}

export interface Mound {
  /** Se para en un momento del armado, en segundos. */
  at: (seconds: number) => void;
  /** Cuánto subió o bajó la yerba en ese punto. */
  height: (x: number, z: number) => number;
  /** Cuánto se corrió la hojita que al principio estaba ahí. */
  driftX: (x: number, z: number) => number;
  driftZ: (x: number, z: number) => number;
}

const GRID = 45;
/** Cuadros guardados por segundo, y pasos de cálculo entre uno y otro. */
const RATE = 30;
const STEPS = 3;
/** Cada paso, la yerba se desmorona varias veces: así acompaña a la cuchara. */
const CRUMBLES = 10;
/** Lo empinada que se sostiene la yerba quieta: unos 37 grados. */
const REPOSE = 0.76;
/** Qué parte de lo que sobra cae cada vez. Con ocho vecinos, más de 0,12 oscila. */
const SPILL = 0.12;
/** Con una sacudida se sostiene bastante menos empinada. */
const LOOSEN = 0.28;
/** Lo que se asienta aunque no esté empinada: redondea los pliegues. */
const SETTLE = 0.0007;
/** Medio ancho de lo que empuja la bombilla, en partes del radio del mate; medio espesor y curva, en metros. */
const BLADE = { across: 0.46, along: 0.003, round: 0.0026 };
/** Alto, corrimiento en x y corrimiento en z. */
const CHANNELS = 3;

export function simulateMound(radius: number, seconds: number, handlingAt: (seconds: number) => Handling): Mound {
  const cell = (2 * radius) / (GRID - 1);
  const size = GRID * GRID;
  const place = (i: number) => (i - (GRID - 1) / 2) * cell;
  const isInside = (i: number, j: number) =>
    i >= 0 && j >= 0 && i < GRID && j < GRID && Math.hypot(place(i), place(j)) <= radius + cell * 0.25;

  const cells: { k: number; x: number; z: number }[] = [];
  /** Cada par de celdas vecinas, una sola vez: índices, y hacia dónde queda una de la otra. */
  const pairs: number[] = [];
  const ways: number[] = [];
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      if (!isInside(i, j)) continue;
      const k = j * GRID + i;
      cells.push({ k, x: place(i), z: place(j) });
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        if (!isInside(i + di, j + dj)) continue;
        const far = Math.hypot(di, dj);
        pairs.push(k, k + dj * GRID + di);
        ways.push(di / far, dj / far, REPOSE * cell * far, di * cell);
      }
    }
  }

  const [links, slopes] = [Uint16Array.from(pairs), Float32Array.from(ways)];

  const height = new Float32Array(size);
  const change = new Float32Array(size);
  const flowX = new Float32Array(size);
  const flowZ = new Float32Array(size);
  const driftX = new Float32Array(size);
  const driftZ = new Float32Array(size);

  const plough = (from: Blade, to: Blade) => {
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const step = Math.hypot(dx, dz);
    // Bajando derecho no va para ningún lado: la yerba se corre hacia la izquierda.
    const [ux, uz] = step > 1e-7 ? [dx / step, dz / step] : [-1, 0];
    let carried = 0;
    let room = 0;
    for (const { k, x, z } of cells) {
      change[k] = 0;
      const [rx, rz] = [x - to.x, z - to.z];
      if (rx * rx + rz * rz > 0.0006) continue;
      const along = rx * ux + rz * uz;
      const side = (rz * ux - rx * uz) / (BLADE.across * radius);
      if (Math.abs(side) < 1 && Math.abs(along) < BLADE.along) {
        const floor = to.y + side * side * BLADE.round;
        if (height[k] > floor) {
          carried += height[k] - floor;
          height[k] = floor;
        }
      }
      // Lo que saca queda en un frente, justo adelante de la cuchara, y arrastra lo de alrededor.
      if (along > BLADE.along * 0.6) {
        const ahead = (along - BLADE.along - 0.2 * radius) / (0.42 * radius);
        change[k] = Math.exp(-ahead * ahead - side * side);
        room += change[k];
      }
      const depth = Math.min(1, Math.max(0, (height[k] - to.y) / 0.004));
      const near = depth * Math.exp(-((along - 0.003) ** 2) / 0.00006 - side * side);
      flowX[k] += dx * near;
      flowZ[k] += dz * near;
    }
    if (carried > 0 && room > 0) for (const { k } of cells) height[k] += (change[k] * carried) / room;
  };

  /** Devuelve si algo se movió. */
  const crumble = ({ lean, shake }: Handling) => {
    let isMoving = false;
    change.fill(0);
    const downhill = Math.tan(lean);
    const hold = 1 - LOOSEN * shake;
    for (let p = 0, w = 0; p < links.length; p += 2, w += 4) {
      const [a, b, limit] = [links[p], links[p + 1], slopes[w + 2] * hold];
      // Con el mate inclinado, lo que está a la izquierda queda más abajo.
      const fall = height[a] - height[b] - downhill * slopes[w + 3];
      const settled = fall * SETTLE;
      change[a] -= settled;
      change[b] += settled;
      if (fall < limit && fall > -limit) continue;
      isMoving = true;
      const moved = (fall > 0 ? fall - limit : fall + limit) * SPILL;
      change[a] -= moved;
      change[b] += moved;
      // Rueda la capa de arriba, de unos milímetros.
      const roll = (moved / 0.008) * cell;
      flowX[a] += roll * slopes[w];
      flowZ[a] += roll * slopes[w + 1];
      flowX[b] += roll * slopes[w];
      flowZ[b] += roll * slopes[w + 1];
    }
    for (const { k } of cells) height[k] += change[k];
    return isMoving;
  };

  /** Lee una grilla en un punto cualquiera, mezclando los cuatro vecinos. */
  const read = (data: Float32Array, channel: number, stride: number, x: number, z: number) => {
    const u = Math.min(GRID - 1.001, Math.max(0, (x + radius) / cell));
    const v = Math.min(GRID - 1.001, Math.max(0, (z + radius) / cell));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    const o = (j * GRID + i) * stride + channel;
    const below = o + GRID * stride;
    return (data[o] * (1 - s) + data[o + stride] * s) * (1 - t) + (data[below] * (1 - s) + data[below + stride] * s) * t;
  };

  const count = Math.round(seconds * RATE) + 1;
  const frames = Array.from({ length: count }, () => new Float32Array(size * CHANNELS));
  // Afuera del círculo se copia el borde: ahí también se lee, por las esquinas de cada celda.
  const edge = Array.from({ length: size }, (_, k) => {
    const [i, j] = [k % GRID, Math.floor(k / GRID)];
    if (isInside(i, j)) return k;
    const shrink = (radius - cell * 0.75) / Math.hypot(place(i), place(j)) / cell;
    const back = (at: number) => Math.round(place(at) * shrink + (GRID - 1) / 2);
    return back(j) * GRID + back(i);
  });

  let last = handlingAt(0);
  for (let frame = 0; frame < count; frame++) {
    for (let s = 1; frame > 0 && s <= STEPS; s++) {
      const next = handlingAt((frame - 1 + s / STEPS) / RATE);
      plough(last.blade, next.blade);
      last = next;
      for (let n = 0; n < CRUMBLES; n++) if (!crumble(next)) break;
    }
    for (const { k, x, z } of cells) {
      const [atX, atZ] = [x + driftX[k], z + driftZ[k]];
      driftX[k] += read(flowX, 0, 1, atX, atZ);
      driftZ[k] += read(flowZ, 0, 1, atX, atZ);
    }
    flowX.fill(0);
    flowZ.fill(0);
    edge.forEach((k, i) => frames[frame].set([height[k], driftX[k], driftZ[k]], i * CHANNELS));
  }

  const now = new Float32Array(size * CHANNELS);
  let shown = -1;
  return {
    at: (time) => {
      const f = Math.min(count - 1, Math.max(0, time * RATE));
      if (f === shown) return;
      shown = f;
      const [a, b, t] = [frames[Math.floor(f)], frames[Math.ceil(f)], f % 1];
      for (let i = 0; i < now.length; i++) now[i] = a[i] + (b[i] - a[i]) * t;
    },
    height: (x, z) => read(now, 0, CHANNELS, x, z),
    driftX: (x, z) => read(now, 1, CHANNELS, x, z),
    driftZ: (x, z) => read(now, 2, CHANNELS, x, z),
  };
}
