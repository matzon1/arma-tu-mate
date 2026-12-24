"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { MathUtils, Vector3, type Group } from "three";
import { useGame } from "@/game/store";
import { stopperPose } from "@/game/stopper";
import { isAtTable } from "@/game/types";
import { anchors, BACKSTAGE, TABLE_Y, WORK } from "../layout";
import { HitArea } from "./HitArea";
import { TableShadow } from "./TableShadow";
import { easeTo } from "./motion";
import { useParts } from "./Model";
import { useGrab } from "./useGrab";
import { useSilhouette } from "./useSilhouette";

/** Medidas del modelo `termo.glb`. */
const STOPPER_Y = 0.274;
const CUP_ON_TOP_Y = 0.2602;
const SPOUT_PIVOT = new Vector3(0.004, 0.2978, 0);
const SPOUT_TIP = new Vector3(-0.0357, 0.0012, 0);
const SPOUT_UP = -0.62;
/** Dónde espera el tapón mientras se llena: al costado, parado sobre su rosca. */
const STOPPER_REST = { x: -0.085, y: 0.0235, z: 0.1 };
/** Punta del pico levantado, en coordenadas del termo. */
const SPOUT = SPOUT_TIP.clone().applyAxisAngle(new Vector3(0, 0, 1), SPOUT_UP).add(SPOUT_PIVOT);

const [bx, by, bz] = BACKSTAGE.thermos;

/** Termo de acero con tapón cebador, pico rojo y taza. */
export function Thermos() {
  const root = useRef<Group>(null);
  const cup = useRef<Group>(null);
  const plug = useRef<Group>(null);
  const isOnTable = useGame((s) => s.station === "mesa");
  const isUsed = useGame((s) => s.session.preparation === "cebado" || !isAtTable(s.station));
  const canPour = useGame((s) => s.session.phase === "cebar" && s.session.reservoir > 0);
  const grab = useGrab(isOnTable && canPour ? "cebar" : null);
  const silhouette = useSilhouette("termo", [root], isOnTable && canPour, "grab");
  const parts = useParts("termo", ["cuerpo", "tapon", "taza", "pico"]);
  const [stopper] = useState(() => parts.tapon.position.clone());

  useFrame((_, delta) => {
    if (!root.current || !cup.current) return;
    const step = Math.min(delta, 0.1);
    const { held, tilt, aim, session, station } = useGame.getState();
    if (held?.action === "cebar") {
      // El pico queda sobre el mate, o donde lo lleve el dedo.
      const angle = 0.95 + tilt * 0.7;
      const { mateSurface } = anchors;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const x = mateSurface.x + aim + 0.006 - (SPOUT.x * cos - SPOUT.y * sin);
      const y = TABLE_Y + 0.165 - (SPOUT.x * sin + SPOUT.y * cos);
      easeTo(root.current, [x, y, mateSurface.z], [0, 0, angle], 6.5, step);
    } else {
      easeTo(root.current, isAtTable(station) ? WORK.thermos : BACKSTAGE.thermos, [0, 0, 0], 6, step);
    }

    // El tapón: gira en la rosca, sale derecho para arriba y recién después va a la mesa.
    const { tapon, pico } = parts;
    const { turn, rise, away } = stopperPose(useGame.getState().stopper);
    const across = MathUtils.smootherstep(away, 0.22, 0.92);
    const drop = MathUtils.smootherstep(away, 0.4, 1);
    tapon.position.set(
      MathUtils.lerp(stopper.x, STOPPER_REST.x, across),
      MathUtils.lerp(STOPPER_Y + rise, STOPPER_REST.y, drop) + 0.05 * Math.sin(Math.min(1, away * 1.7) * (Math.PI / 2)) * (1 - drop),
      MathUtils.lerp(stopper.z, STOPPER_REST.z, across),
    );
    tapon.rotation.set(0, turn + away * 0.5, Math.sin(away * Math.PI) * 0.3);
    plug.current?.position.set(tapon.position.x, tapon.position.y - STOPPER_REST.y, tapon.position.z);
    const isReady = isAtTable(station) && session.phase === "cebar";
    pico.rotation.z = MathUtils.damp(pico.rotation.z, isReady ? SPOUT_UP : 0, 8, step);

    // La taza tapa el termo hasta que se empieza a matear.
    easeTo(cup.current, isAtTable(station) ? WORK.cup : [bx, by + CUP_ON_TOP_Y, bz], [0, 0, 0], 5, step);

    root.current.updateMatrixWorld();
    anchors.thermosSpout.copy(SPOUT).applyMatrix4(root.current.matrixWorld);
  });

  return (
    <group visible={isUsed}>
      <group ref={root} position={BACKSTAGE.thermos} {...grab} {...silhouette}>
        <primitive object={parts.cuerpo} />
        <primitive object={parts.tapon} />
        <group ref={plug} position-y={STOPPER_Y} />
        <HitArea radius={0.068} height={0.32} x={0.012} />
      </group>
      <group ref={cup} position={[bx, by + CUP_ON_TOP_Y, bz]}>
        <primitive object={parts.taza} />
      </group>
      <TableShadow name="termo" of={root} order={2} />
      <TableShadow name="taza" of={cup} order={3} />
      <TableShadow name="tapon" of={plug} order={4} />
    </group>
  );
}
