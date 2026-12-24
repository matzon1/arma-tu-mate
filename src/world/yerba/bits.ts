import { Color, InstancedMesh, type Material } from "three";
import { bitGeometry } from "../geometry/leaf";
import { CUTS, STICK_COLORS, type YerbaLook } from "../materials/yerba";

export interface Bit {
  scale: readonly [number, number, number];
  isStick: boolean;
}

/** Pedacitos sueltos de una molienda, de todas sus formas: una malla por forma. */
export function createBits(cut: YerbaLook, count: number, random: () => number, material: Material) {
  const { bits, colors } = CUTS[cut];
  const all = bits.reduce((sum, bit) => sum + bit.count, 0);
  return bits.map(({ shape, count: share, size: [min, max], width }) => {
    const isStick = shape === "palo";
    const amount = Math.max(1, Math.round((share / all) * count));
    const mesh = new InstancedMesh(bitGeometry(shape), material, amount);
    mesh.frustumCulled = false;
    // Al tocar responde `HitArea`.
    mesh.raycast = () => {};
    const palette = isStick ? STICK_COLORS : colors;
    const pieces: Bit[] = Array.from({ length: amount }, (_, i) => {
      const tone = 0.68 + random() ** 0.8 * 0.55;
      mesh.setColorAt(i, new Color(palette[Math.floor(random() * palette.length)]).multiplyScalar(tone));
      const size = min + random() ** 2.1 * (max - min);
      const wide = size * width * (0.75 + random() * 0.5);
      return { isStick, scale: [size, isStick ? wide : size * (0.7 + random() * 0.5), wide] };
    });
    return { mesh, pieces };
  });
}

/** Cuántos pedacitos se ven sobre la yerba servida. */
export const bitCount = (cut: YerbaLook) => CUTS[cut].bits.reduce((sum, { count }) => sum + count, 0);
