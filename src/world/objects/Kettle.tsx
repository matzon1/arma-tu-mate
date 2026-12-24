"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, Vector3, type Group } from "three";
import { isOut } from "@/game/stopper";
import { KETTLE_REACH_SECONDS } from "@/game/flow";
import { useGame } from "@/game/store";
import { isAtTable } from "@/game/types";
import { anchors, BACKSTAGE, WORK } from "../layout";
import { Cord } from "./Cord";
import { HitArea } from "./HitArea";
import { TableShadow } from "./TableShadow";
import { useParts } from "./Model";
import { easeTo } from "./motion";
import { useGrab } from "./useGrab";

const SPOUT = new Vector3(-0.166, 0.173, 0);
/** Por segundo: va más despacio que vuelve. */
const REACH = 1 / (KETTLE_REACH_SECONDS - 0.12);
const RETURN = 1 / 1.25;
/** De la boca del termo a la punta del pico. */
const OVER_MOUTH = { x: 0.013, y: 0.062 };
/** Apenas se separa, la única sombra que toca la mesa es la de la base. */
const LIFT_OFF = 0.03;
const { clamp, damp, lerp, smootherstep } = MathUtils;
const tip = new Vector3();

/** Pava eléctrica: la jarra se levanta y la base queda en la mesa. */
export function Kettle() {
  const root = useRef<Group>(null);
  const base = useRef<Group>(null);
  const shake = useRef<Group>(null);
  const pour = useRef(0);
  const lean = useRef(0.4);
  const isOnTable = useGame((s) => s.station === "mesa");
  const isUsed = useGame((s) => s.session.preparation === "cebado" || !isAtTable(s.station));
  const phase = useGame((s) => s.session.phase);
  const isHeating = useGame((s) => s.session.kettleStatus === "calentando");
  const parts = useParts("pava", ["base", "jarra", "luz_aro"]);
  const grab = useGrab(isOnTable && phase === "termo" ? "pasarAlTermo" : null);
  const turnOn =
    isOnTable && phase === "calentar"
      ? { onClick: () => useGame.getState().dispatch({ type: "encenderPava" }) }
      : {};

  useFrame(({ clock }, delta) => {
    if (!root.current || !base.current || !shake.current) return;
    const step = Math.min(delta, 0.1);
    const { held, session, station, stopper } = useGame.getState();
    const home = isAtTable(station) ? WORK.kettle : BACKSTAGE.kettle;
    easeTo(base.current, home, [0, 0, 0], 6, step);

    // Si el tapón todavía está puesto, la pava espera en su base.
    const isPouring = held?.action === "pasarAlTermo" && isOut(stopper);
    pour.current = clamp(pour.current + (isPouring ? REACH : -RETURN) * step, 0, 1);
    const t = pour.current;
    const rise = smootherstep(t, 0, 0.5);
    const across = smootherstep(t, 0.16, 0.8);
    const tipped = smootherstep(t, 0.5, 1);
    // A medida que se vacía hay que inclinarla más. El pulso nunca queda del todo quieto.
    const time = clock.elapsedTime;
    lean.current = damp(lean.current, 0.4 + (1 - session.kettleWater) * 0.52, 3, step);
    const angle =
      lean.current * tipped + 0.05 * Math.sin(across * Math.PI) + tipped * 0.007 * Math.sin(time * 2.1);

    // Se la lleva de la punta del pico: así gira en el lugar y el chorro no pasea.
    const { thermosMouth } = anchors;
    const { x, y, z } = base.current.position;
    tip.set(
      lerp(x + SPOUT.x, thermosMouth.x + OVER_MOUTH.x, across) + tipped * 0.0012 * Math.sin(time * 1.6),
      lerp(y + SPOUT.y, thermosMouth.y + OVER_MOUTH.y, rise) + 0.022 * Math.sin(across * Math.PI),
      lerp(z, thermosMouth.z, across) + tipped * 0.0009 * Math.sin(time * 1.3 + 1),
    );
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    root.current.position.set(
      tip.x - (SPOUT.x * cos - SPOUT.y * sin),
      tip.y - (SPOUT.x * sin + SPOUT.y * cos),
      tip.z,
    );
    root.current.rotation.set(0, 0, angle);

    // Cerca del hervor tiembla apenas.
    const heat = session.kettleStatus === "calentando" ? session.waterTemperature / 90 : 0;
    shake.current.rotation.z = Math.sin(clock.elapsedTime * 62) * 0.0012 * heat * heat;

    root.current.updateMatrixWorld();
    anchors.kettleSpout.copy(SPOUT).applyMatrix4(root.current.matrixWorld);
  });

  return (
    <group visible={isUsed} {...grab} {...turnOn}>
      <group ref={base} position={BACKSTAGE.kettle}>
        <primitive object={parts.base} />
      </group>
      <group ref={root} position={BACKSTAGE.kettle}>
        <group ref={shake}>
          <primitive object={parts.jarra} />
          <primitive object={parts.luz_aro} visible={isHeating} />
        </group>
        <HitArea radius={0.12} height={0.21} />
      </group>
      <Cord from={base} />
      <TableShadow name="pava" of={root} reach={LIFT_OFF} order={4} />
      <TableShadow name="base" of={base} without={root} reach={LIFT_OFF} order={5} />
    </group>
  );
}
