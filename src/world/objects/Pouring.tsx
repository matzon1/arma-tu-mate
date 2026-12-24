"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BufferAttribute, BufferGeometry, InstancedMesh, Mesh, Object3D, SphereGeometry, Vector3,
} from "three";
import { isOverMate } from "@/game/flow";
import { useGame } from "@/game/store";
import { seeded } from "../geometry/random";
import { anchors } from "../layout";
import { clearMaterial } from "../materials/clear";
import { createStream, MAX_PARCELS } from "../stream";

/** Un anillo por gota, más la punta de arriba y la de abajo. */
const RINGS = MAX_PARCELS + 2;
const SIDES = 14;
const DROPS = 26;
/** Al llenar el termo, el chorro se pierde adentro del cuello. */
const NECK = 0.045;

const along = new Vector3();
const side = new Vector3();
const front = new Vector3();
const Z = new Vector3(0, 0, 1);

/** Chorro de agua o jugo, con salpicaduras donde cae. */
export function LiquidStream() {
  const juice = useGame((s) => s.session.preparation === "terere");
  const { body, drops, helper, seeds, stream } = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(RINGS * (SIDES + 1) * 3), 3),
    );
    const index: number[] = [];
    for (let i = 0; i < RINGS - 1; i++) {
      for (let j = 0; j < SIDES; j++) {
        const a = i * (SIDES + 1) + j;
        const b = a + SIDES + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    geometry.setIndex(index);
    const material = juice
      ? clearMaterial({ color: "#f0951c", body: 0.85, edge: 0.2, roughness: 0.08 })
      : clearMaterial({ color: "#dce9ec", body: 0.3, edge: 0.95, roughness: 0.015 });
    const body = new Mesh(geometry, material);
    body.frustumCulled = false;
    // Por delante del vapor, que si no lo borra.
    body.renderOrder = 10;
    const drops = new InstancedMesh(new SphereGeometry(1, 10, 8), material, DROPS);
    drops.frustumCulled = false;
    drops.renderOrder = 7;
    const random = seeded(3);
    const seeds = Array.from({ length: DROPS }, () => ({
      angle: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.8,
      phase: random(),
      size: 0.0005 + random() * 0.0011,
    }));
    return { body, drops, helper: new Object3D(), seeds, stream: createStream() };
  }, [juice]);

  useFrame(({ clock }, delta) => {
    const { held, flow, aim, station } = useGame.getState();
    if (station !== "mesa") stream.clear();
    const isTransfer = useGame.getState().session.phase === "termo" || held?.action === "pasarAlTermo";
    const isActive = flow > 0 && (held?.action === "pasarAlTermo" || held?.action === "cebar");

    const from = isTransfer ? anchors.kettleSpout : juice ? anchors.jugSpout : anchors.thermosSpout;
    const to = isTransfer ? anchors.thermosMouth : anchors.landing;
    const width = isActive ? 0.0018 + 0.0056 * Math.sqrt(flow) : 0;
    stream.advance(Math.min(delta, 0.1), from, to, width, isTransfer ? NECK : 0);

    const { parcels } = stream;
    body.visible = parcels.length > 1;
    if (body.visible) {
      const { position } = body.geometry.attributes;
      const count = parcels.length;
      const ring = (row: number, at: Vector3, radius: number, age: number) => {
        // El chorro sale chato del pico y se va trenzando.
        const flat = 0.2 * Math.cos(age * 52) * Math.max(0, 1 - age * 5);
        for (let j = 0; j <= SIDES; j++) {
          const angle = (j / SIDES) * Math.PI * 2;
          const a = Math.cos(angle) * radius * (1 - flat);
          const b = Math.sin(angle) * radius * (1 + flat);
          position.setXYZ(
            row * (SIDES + 1) + j,
            at.x + side.x * a + front.x * b,
            at.y + side.y * a + front.y * b,
            at.z + side.z * a + front.z * b,
          );
        }
      };
      parcels.forEach(({ at, speed, radius, age }, i) => {
        along.copy(speed).normalize();
        side.crossVectors(along, Z).normalize();
        front.crossVectors(along, side);
        // Las dos puntas terminan redondas, como una gota.
        const tail = isActive ? 1 : Math.min(1, Math.sqrt((i + 0.4) / 4));
        const head = stream.landed > 0 ? 1 : Math.min(1, Math.sqrt((count - i - 0.6) / 4));
        const shown = radius * tail * head;
        if (i === 0) ring(0, isActive ? from : at, isActive ? shown : 0, age);
        ring(i + 1, at, shown, age);
        if (i === count - 1) ring(count + 1, at, 0, age);
      });
      body.geometry.setDrawRange(0, (count + 1) * SIDES * 6);
      position.needsUpdate = true;
      body.geometry.computeVertexNormals();
    }

    // Contra la madera salpica más lejos que contra la yerba.
    const spread = !isTransfer && !isOverMate(aim) ? 2.6 : 1;
    const time = clock.elapsedTime;
    drops.visible = !isTransfer && stream.landed > 0.02;
    if (!drops.visible) return;
    seeds.forEach((seed, i) => {
      const life = (time * 2.6 + seed.phase) % 1;
      const reach = seed.speed * 0.016 * life * spread;
      helper.position.set(
        to.x + Math.cos(seed.angle) * reach,
        to.y + (life - life * life) * 0.03 * seed.speed * spread,
        to.z + Math.sin(seed.angle) * reach,
      );
      helper.rotation.set(life * 3, seed.angle, 0);
      helper.scale.setScalar(seed.size * (1 - life * 0.5) * stream.landed);
      helper.updateMatrix();
      drops.setMatrixAt(i, helper.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={body} />
      <primitive object={drops} />
    </>
  );
}
