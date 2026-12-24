"use client";

import { useFrame } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { useTexture } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  MathUtils, Mesh, MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, Vector3, type Group,
} from "three";
import { reservoirRatio } from "@/domain/session";
import { useGame } from "@/game/store";
import { isAtTable } from "@/game/types";
import { useRoutes } from "@/i18n/client";
import { createTiltedFill } from "../geometry/tiltedFill";
import type { ProfilePoint } from "../geometry/vessels";
import { anchors, TABLE_Y, TERERE_SHELF, WORK } from "../layout";
import { useGlass } from "../materials/glass";
import { SEATS } from "../straws";
import { HitArea } from "./HitArea";
import { easeTo } from "./motion";
import { useChoose } from "./choose";
import { useGrab } from "./useGrab";
import { useSilhouette } from "./useSilhouette";
import { Dew } from "./Dew";
import { Model, useParts } from "./Model";
import { IceCube, Vaso } from "./Vaso";
import { EMPTY, type Contents } from "../yerba/contents";
import { YerbaBed } from "../yerba/YerbaBed";
import { TableShadow } from "./TableShadow";
import { Bombilla, StrawSeat } from "./Bombilla";
import { Chill } from "./Chill";

/** Por dentro, del borde al fondo. Las mismas medidas que en `blender/jarra.py`. */
const JUG_INNER: readonly ProfilePoint[] = [
  [0.0502, 0.2262], [0.0478, 0.208], [0.046, 0.19], [0.0492, 0.152], [0.0572, 0.102],
  [0.0598, 0.062], [0.055, 0.026], [0.046, 0.0135], [0, 0.0115],
];
/** Por fuera: ahí se condensan las gotitas. */
const JUG_OUTER: readonly ProfilePoint[] = [
  [0.0526, 0.224], [0.0492, 0.19], [0.0526, 0.152], [0.0608, 0.102], [0.0634, 0.062], [0.0602, 0.026], [0.05, 0.005],
];
const SPOUT = new Vector3(-0.067, 0.231, 0);
const EMPTY_Y = 0.017;
const FULL_Y = 0.184;
/** Deja ver el espesor del vidrio. */
const JUICE_INSET = 0.0022;

/** Jarra de vidrio con jugo de naranja, rodajas y hielo. */
export function Jug() {
  const router = useRouter();
  const routes = useRoutes();
  const root = useRef<Group>(null);
  const glassOnShelf = useRef<Group>(null);
  const floating = useRef<Group>(null);
  const isInUse = useGame((s) => isAtTable(s.station) && s.yerbaId === "terere-paraguayo");
  const isOnShelf = useGame((s) => s.station === "yerbas" || s.station === "yerba");
  const canPour = useGame((s) => s.station === "mesa" && s.session.reservoir > 0);
  const grab = useGrab(isInUse && canPour ? "cebar" : null);

  const glass = useGlass();
  const model = useParts("jarra", ["vidrio", "manija"]);
  const [pulp, top] = useTexture(["/textures/jugo-color.webp", "/textures/jugo-tapa.webp"]);
  const juice = useMemo(() => {
    const side = pulp.clone();
    side.wrapS = side.wrapT = RepeatWrapping;
    const cover = top.clone();
    for (const map of [side, cover]) {
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 8;
      map.needsUpdate = true;
    }
    const look = { roughness: 0.42, specularIntensity: 0.4, emissive: "#c25a00", emissiveIntensity: 0.1 };
    const fill = createTiltedFill(JUG_INNER, JUICE_INSET);
    const mesh = new Mesh(fill.geometry, [
      new MeshPhysicalMaterial({ ...look, map: side }),
      new MeshPhysicalMaterial({ ...look, map: cover, roughness: 0.3 }),
    ]);
    mesh.raycast = () => {};
    // Lo último que se dibujó va junto con el jugo: si se rehace uno, se rehace el otro.
    return { mesh, pour: fill.pour, shown: { ratio: -1, angle: 0 } };
  }, [pulp, top]);
  useLayoutEffect(() => {
    for (const piece of [model.vidrio, model.manija])
      piece.traverse((part) => {
        if (part instanceof Mesh) part.material = glass;
      });
  }, [model, glass]);

  useFrame((_, delta) => {
    if (!root.current || !floating.current) return;
    const step = Math.min(delta, 0.1);
    const { held, tilt, aim, session } = useGame.getState();
    if (!isInUse) {
      root.current.position.set(...TERERE_SHELF.jug);
      root.current.rotation.set(0, 0, 0);
    } else if (held?.action === "cebar") {
      const angle = 0.6 + (1 - reservoirRatio(session)) * 0.45 + tilt * 0.4;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const x = anchors.mateSurface.x + aim + 0.012 - (SPOUT.x * cos - SPOUT.y * sin);
      const y = TABLE_Y + 0.2 - (SPOUT.x * sin + SPOUT.y * cos);
      easeTo(root.current, [x, y, anchors.mateSurface.z], [0, 0, angle], 6.5, step);
    } else if (root.current.position.z < -1) root.current.position.set(...WORK.jug);
    else easeTo(root.current, WORK.jug, [0, 0, 0], 6, step);

    // El jugo queda horizontal aunque la jarra se vuelque, y todo lo que flota va con él.
    const ratio = isInUse ? reservoirRatio(session) : 1;
    const angle = root.current.rotation.z;
    const { shown } = juice;
    if (Math.abs(ratio - shown.ratio) > 5e-4 || Math.abs(angle - shown.angle) > 1e-3 || (ratio === 0 && shown.ratio > 0)) {
      Object.assign(shown, { ratio, angle });
      juice.mesh.visible = ratio > 0;
      const middle = juice.pour(MathUtils.lerp(EMPTY_Y, FULL_Y, ratio), angle);
      floating.current.position.set(middle.x, Math.max(0.026, middle.y), 0);
      floating.current.rotation.z = -angle;
      floating.current.scale.setScalar(MathUtils.lerp(0.82, 1, ratio));
    }

    root.current.updateMatrixWorld();
    anchors.jugSpout.copy(SPOUT).applyMatrix4(root.current.matrixWorld);
  });

  const choose = useChoose(isOnShelf, () =>
    router.push(routes.matear("terere", "terere-paraguayo")),
  );

  const shelved = useSilhouette("terere-paraguayo", [root, glassOnShelf], isOnShelf);
  const inHand = useSilhouette("jarra", [root], isInUse && canPour, "grab");

  return (
    <>
      <group
        ref={root}
        position={TERERE_SHELF.jug}
        {...(isOnShelf ? choose : grab)}
        {...(isOnShelf ? shelved : inHand)}
      >
        <primitive object={juice.mesh} />
        <group ref={floating}>
          <IceCube position={[-0.021, 0.001, 0.021]} rotation={[0.2, 0.4, 0.3]} />
          <IceCube position={[0.013, 0.003, 0.027]} rotation={[0.5, 1, 0]} />
          <IceCube position={[0.029, 0, 0.002]} rotation={[-0.3, 0.2, 0.5]} />
          <IceCube position={[-0.002, 0.005, -0.004]} rotation={[0.25, 0.8, -0.35]} />
          <IceCube position={[0.009, 0, -0.028]} rotation={[-0.2, 0.5, 0.2]} />
          <Model name="naranja" position={[-0.018, 0.006, -0.016]} rotation={[0.42, 0.4, 0.3]} />
          <Model name="naranja" position={[0.02, 0.011, 0.014]} rotation={[1.12, 0.3, -0.42]} scale={0.9} />
          <Model name="menta" position={[-0.004, 0.019, 0.004]} rotation={[0.1, 1.9, 0.2]} scale={1.15} />
        </group>
        <primitive object={model.manija} />
        <primitive object={model.vidrio} />
        <Dew profile={JUG_OUTER} />
        <HitArea radius={0.085} height={0.24} x={0.01} />
      </group>
      {isInUse && <TableShadow name="jarra" of={root} order={2} />}
      {!isInUse && (
        <group ref={glassOnShelf} position={TERERE_SHELF.glass} {...(isOnShelf ? choose : {})} {...shelved}>
          <Vaso />
          <YerbaBed mateId="terere" cut="gruesa" read={readyGlass} juice />
          <Chill liquid={noJuice} />
          <StrawSeat mateId="terere">
            <Bombilla mateId="terere" />
          </StrawSeat>
          <HitArea radius={0.055} height={0.18} />
        </group>
      )}
    </>
  );
}

/** Armado pero todavía sin jugo. */
const READY_GLASS: Contents = {
  ...EMPTY,
  yerba: 1,
  dig: 1,
  strawX: SEATS.terere.x,
  strawZ: SEATS.terere.z,
};
const readyGlass = () => READY_GLASS;
const noJuice = () => 0;
