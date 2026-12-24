"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CatmullRomCurve3, Color, DataTexture, DataUtils, HalfFloatType, InstancedMesh, LinearFilter,
  MathUtils, Object3D, RedFormat, TubeGeometry, Vector3, type Mesh,
} from "three";
import type { MateId } from "@/domain/catalog";
import { VESSEL_ML } from "@/domain/session";
import { isOverMate } from "@/game/flow";
import { useGame } from "@/game/store";
import { seeded } from "../geometry/random";
import { anchors, TABLE_Y, WORK } from "../layout";
import { clearMaterial } from "../materials/clear";
import { puddleMaterial, type PuddleUniforms } from "../materials/wet";
import { AREA, Puddle } from "../puddle";

const [mateX, , mateZ] = WORK.mate;
const WIDTH = AREA.cols * AREA.cell;
const DEPTH = AREA.rows * AREA.cell;
/** Pasos de desparrame por cuadro. */
const STEPS = 3;

const WATER = { tint: new Color("#1a120b"), body: 0.26 };
const TEA = { tint: new Color("#4a4818"), body: 0.5 };
const JUICE = { tint: new Color("#e2981c"), body: 0.86 };

/** Lo que cae afuera del mate: el charco, las gotas sueltas y lo que desborda. */
export function Spill() {
  const mesh = useRef<Mesh>(null);
  const isJuice = useGame((s) => s.session.preparation === "terere");
  const spilled = useRef(0);
  const { puddle, texture, uniforms, material, random } = useMemo(() => {
    const texture = new DataTexture(
      new Uint16Array(AREA.cols * AREA.rows), AREA.cols, AREA.rows, RedFormat, HalfFloatType,
    );
    texture.minFilter = texture.magFilter = LinearFilter;
    const uniforms: PuddleUniforms = {
      uWater: { value: texture },
      uTint: { value: WATER.tint.clone() },
      uBody: { value: WATER.body },
      uSplash: { value: new Vector3() },
      uTime: { value: 0 },
    };
    return {
      puddle: new Puddle(), texture, uniforms, material: puddleMaterial(uniforms), random: seeded(9),
    };
  }, []);

  useFrame(({ clock }, delta) => {
    if (!mesh.current) return;
    const { session, aim, flow, held, station } = useGame.getState();
    const isHere = station === "mesa";
    const total = isHere ? session.spilled : 0;
    const fresh = (total - spilled.current) * VESSEL_ML[session.preparation];
    spilled.current = total;
    const isOutside = !isOverMate(aim);

    if (fresh > 0) {
      if (isOutside) {
        const { x, z } = anchors.landing;
        puddle.add(x, z, fresh * 0.9, 0.011);
        // Salpica alrededor: muchas gotas cerca y alguna bien lejos.
        for (let share = fresh * 0.1; share > 0; share -= 0.05) {
          const angle = random() * Math.PI * 2;
          const reach = 0.02 + Math.pow(random(), 2) * 0.16;
          puddle.add(x + Math.cos(angle) * reach, z + Math.sin(angle) * reach * 0.8, Math.min(share, 0.05), 0);
        }
      } else {
        // Chorrea por el mate y asoma alrededor de la base, más hacia adelante.
        for (let k = 0; k < 3; k++) {
          const angle = random() * Math.PI * 2;
          const reach = 0.022 + random() * 0.032;
          puddle.add(mateX + Math.cos(angle) * reach, mateZ + 0.006 + Math.sin(angle) * reach, fresh / 3, 0.007);
        }
      }
      const share = session.spilled > 0 ? session.overflowed / session.spilled : 0;
      uniforms.uTint.value.copy(isJuice ? JUICE.tint : WATER.tint);
      if (!isJuice) uniforms.uTint.value.lerp(TEA.tint, share);
      uniforms.uBody.value = isJuice ? JUICE.body : MathUtils.lerp(WATER.body, TEA.body, share);
    }

    mesh.current.visible = !puddle.isDry;
    if (puddle.isDry) return;
    let changed = fresh > 0;
    if (total === 0) {
      puddle.dry(Math.exp(-delta * 7));
      changed = true;
    }
    for (let i = 0; i < STEPS; i++) changed = puddle.flow() || changed;
    if (changed) {
      const pixels = texture.image.data as unknown as Uint16Array;
      puddle.height.forEach((height, i) => {
        pixels[i] = height === 0 ? 0 : DataUtils.toHalfFloat(height);
      });
      texture.needsUpdate = true;
    }
    const isFalling = held?.action === "cebar" && isOutside ? Math.sqrt(flow) : 0;
    const { uSplash, uTime } = uniforms;
    uSplash.value.set(anchors.landing.x, anchors.landing.z, MathUtils.damp(uSplash.value.z, isFalling, 6, delta));
    uTime.value = clock.elapsedTime;
  });

  return (
    <>
      {/* Girado así, la primera fila de la grilla queda al fondo de la mesa. */}
      <mesh
        ref={mesh}
        material={material}
        position={[AREA.x + WIDTH / 2, TABLE_Y + 0.0016, AREA.z + DEPTH / 2]}
        rotation-x={-Math.PI / 2}
        scale-y={-1}
        renderOrder={-3}
        visible={false}
      >
        <planeGeometry args={[WIDTH, DEPTH]} />
      </mesh>
      <Overflow isJuice={isJuice} />
    </>
  );
}

const FALLS = 8;
/** Por dónde chorrea: pasa por arriba del borde y baja pegado a la panza. Radio y altura. */
const RUN: Record<MateId, readonly (readonly [number, number])[]> = {
  argentino: [
    [0.036, 0.1045], [0.0445, 0.1092], [0.0462, 0.104], [0.0424, 0.093], [0.0405, 0.082],
    [0.0425, 0.066], [0.0424, 0.05], [0.0392, 0.032], [0.0345, 0.016], [0.0345, 0.001],
  ],
  camionero: [
    [0.038, 0.1014], [0.048, 0.1052], [0.0574, 0.1044], [0.0592, 0.099], [0.0584, 0.08],
    [0.0574, 0.05], [0.0566, 0.02], [0.0566, 0.001],
  ],
  terere: [
    [0.0355, 0.1168], [0.0376, 0.1199], [0.0392, 0.1165], [0.0424, 0.1], [0.0464, 0.068],
    [0.0456, 0.045], [0.0427, 0.022], [0.0362, 0.006], [0.037, 0.001],
  ],
};
const ALONG = 60;

/** Cinta de agua: finita, ancha y con la forma despareja del agua que baja. */
function runGeometry(mateId: MateId) {
  const path = new CatmullRomCurve3(RUN[mateId].map(([r, y]) => new Vector3(r, y, 0)));
  const geometry = new TubeGeometry(path, ALONG, 0.0009, 10);
  const { position } = geometry.attributes;
  const ring = position.count / (ALONG + 1);
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / ring) / ALONG;
    const width = 3.1 - 1.5 * t + 0.7 * Math.sin(t * 9) + 0.4 * Math.sin(t * 23);
    position.setZ(i, position.getZ(i) * width + 0.0032 * t * Math.sin(t * 6.5));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Hilos que caen por el borde cuando el mate rebalsa. */
function Overflow({ isJuice }: { isJuice: boolean }) {
  const mateId = useGame((s) => s.mateId ?? "argentino");
  const shown = useRef(0);
  const last = useRef(0);
  const { falls, seeds, helper } = useMemo(() => {
    const falls = new InstancedMesh(
      runGeometry(mateId),
      isJuice
        ? clearMaterial({ color: "#f0951c", body: 0.85, edge: 0.2, roughness: 0.08 })
        : clearMaterial({ color: "#b9bd86", body: 0.34, edge: 0.5, roughness: 0.03 }),
      FALLS,
    );
    falls.frustumCulled = false;
    falls.renderOrder = 7;
    falls.raycast = () => {};
    const random = seeded(14);
    return {
      falls,
      helper: new Object3D(),
      seeds: Array.from({ length: FALLS }, (_, i) => ({
        angle: ((i + random() * 0.9) / FALLS) * Math.PI * 2,
        width: 0.35 + Math.pow(random(), 2) * 1.9,
        pulse: 5 + random() * 8,
      })),
    };
  }, [mateId, isJuice]);

  useFrame(({ clock }, delta) => {
    const { session, station } = useGame.getState();
    const isRunning = station === "mesa" && session.overflowed > last.current;
    last.current = session.overflowed;
    // Arranca de golpe y se corta de a poco, como cuando deja de caer agua.
    shown.current = isRunning ? Math.min(1, shown.current + delta * 6) : Math.max(0, shown.current - delta * 1.6);
    falls.visible = shown.current > 0.02;
    if (!falls.visible) return;
    helper.position.set(...WORK.mate);
    seeds.forEach(({ angle, width, pulse }, i) => {
      const beat = 0.8 + 0.2 * Math.sin(clock.elapsedTime * pulse + i);
      helper.rotation.set(0, angle + Math.sin(clock.elapsedTime * 2 + i) * 0.03, 0);
      helper.scale.set(1, 1, Math.max(shown.current * width * beat, 0.001));
      helper.updateMatrix();
      falls.setMatrixAt(i, helper.matrix);
    });
    falls.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={falls} />;
}
