"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Euler,
  Group,
  InstancedBufferAttribute,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from "three";
import { findYerba } from "@/domain/catalog";
import { FULL_FLOW } from "@/game/flow";
import { useGame } from "@/game/store";
import { breath, createTrail, lifeOf } from "../fall";
import { seeded } from "../geometry/random";
import { VESSELS } from "../geometry/vessels";
import { anchors, TABLE_Y } from "../layout";
import { fallingCord, fallingLeaves, type FallUniforms } from "../materials/falling";
import { usePhoto } from "../materials/yerba";
import { useDetailed } from "../quality";
import { createBits } from "./bits";

/** Hojitas de cada molienda. La fina es casi polvo: lleva más y más chicas. */
const COUNT = { fina: 13000, gruesa: 10000 } as const;
/** El cordón: puntos a lo largo y alrededor. */
const CORD = { along: 72, around: 16 };
/** Cuadros que se dibuja vacío al aparecer: así la placa de video ya lo conoce cuando hace falta. */
const WARM_UP = 4;
/** Vuelve a empezar mucho antes de que falte precisión. */
const WRAP = 600;

/** Yerba que resbala por el pico del paquete y cae en el mate. */
export function YerbaFall() {
  const cut = useGame((s) => findYerba(s.yerbaId ?? "")?.cut ?? "gruesa");
  const detailed = useDetailed();
  const photo = usePhoto(`yerba-${cut}`);
  const { group, uniforms, trail, state } = useMemo(() => {
    const random = seeded(21);
    const trail = createTrail();
    const uniforms: FallUniforms = {
      uTime: { value: 0 },
      uTrail: { value: trail.data },
      uSince: { value: 0 },
      uTo: { value: anchors.pileTop },
      uMouthY: { value: 1 },
    };
    const group = new Group();
    const material = fallingLeaves(new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide }), uniforms);
    const spread = () => (random() + random() + random()) / 1.5 - 1;
    const helper = new Object3D();
    const count = detailed ? COUNT[cut] : COUNT[cut] * 0.45;
    for (const { mesh, pieces } of createBits(cut, count, random, material)) {
      const seed = new InstancedBufferAttribute(new Float32Array(pieces.length * 4), 4);
      const trait = new InstancedBufferAttribute(new Float32Array(pieces.length * 2), 2);
      pieces.forEach(({ scale, isStick }, i) => {
        helper.setRotationFromEuler(new Euler(random() * 6.3, random() * 6.3, random() * 6.3));
        helper.scale.set(...scale);
        helper.updateMatrix();
        mesh.setMatrixAt(i, helper.matrix);
        seed.setXYZW(i, random(), spread(), spread(), random() * 2 - 1);
        trait.setXY(i, isStick ? 0.2 : random(), random() * 6.3);
      });
      mesh.geometry.setAttribute("seed", seed);
      mesh.geometry.setAttribute("trait", trait);
      group.add(mesh);
    }
    const cord = new Mesh(
      cordGeometry(),
      fallingCord(new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide }), uniforms, photo.map),
    );
    cord.frustumCulled = false;
    cord.raycast = () => {};
    group.add(cord);
    return { group, uniforms, trail, state: { flow: 0, warm: WARM_UP } };
  }, [cut, detailed, photo]);

  useFrame(({ clock }, delta) => {
    const { held, flow, mateId } = useGame.getState();
    const step = Math.min(delta, 0.1);
    const wanted = held?.action === "echarYerba" ? flow / FULL_FLOW : 0;
    // Se suelta y se corta de a poco, aunque el dedo lo haga de golpe.
    state.flow = MathUtils.damp(state.flow, wanted, wanted > state.flow ? 9 : 14, step);
    if (state.flow < 0.004) state.flow = 0;
    const time = clock.elapsedTime % WRAP;
    trail.advance(step, anchors.packMouth, state.flow * breath(time));

    if (state.warm > 0) state.warm--;
    group.visible = state.warm > 0 || trail.quiet < lifeOf(0.14);
    if (!group.visible) return;
    uniforms.uTime.value = time;
    uniforms.uSince.value = trail.since;
    uniforms.uMouthY.value = TABLE_Y + VESSELS[mateId ?? "argentino"].mouthY;
  });

  return <primitive object={group} />;
}

/** Solo dice dónde queda cada punto a lo largo y alrededor; el lugar lo pone el material. */
function cordGeometry() {
  const { along, around } = CORD;
  const geometry = new BufferGeometry();
  const place = new Float32Array((along + 1) * (around + 1) * 3);
  const index: number[] = [];
  for (let i = 0; i <= along; i++)
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      place.set([i / along, (j / around) * Math.PI * 2, 0], k * 3);
      if (i < along && j < around) index.push(k, k + 1, k + around + 1, k + 1, k + around + 2, k + around + 1);
    }
  geometry.setAttribute("position", new BufferAttribute(place, 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(place.length), 3));
  geometry.setIndex(index);
  return geometry;
}
