"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  MathUtils,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type Texture,
} from "three";
import { findYerba, resolveMateId, type YerbaId } from "@/domain/catalog";
import { useGame } from "@/game/store";
import { isAtTable } from "@/game/types";
import { useRoutes } from "@/i18n/client";
import { foldEnd, layOutMouth, mouthGeometry, packGeometry, spoutTip, type PackSize } from "../geometry/pack";
import { anchors, PACK_SHELF, TABLE_Y, WORK } from "../layout";
import { usePhoto } from "../materials/yerba";
import { HitArea } from "./HitArea";
import { easeTo } from "./motion";
import { useChoose } from "./choose";
import { TableShadow } from "./TableShadow";
import { useGrab } from "./useGrab";
import { useSilhouette } from "./useSilhouette";

export type PackId = Exclude<YerbaId, "terere-paraguayo">;

/** Ancho real de cada paquete, según su etiqueta, y color del papel en la tapa. */
const PRINT: Record<PackId, { width: number; lid: string }> = {
  playadito: { width: 0.0915, lid: "#ecd21b" },
  taragui: { width: 0.119, lid: "#d9161a" },
  andresito: { width: 0.1045, lid: "#b3121c" },
  cbse: { width: 0.118, lid: "#e9ecdf" },
  "la-merced": { width: 0.1135, lid: "#2a6a35" },
  union: { width: 0.1195, lid: "#04651f" },
  mananita: { width: 0.118, lid: "#f2c50a" },
  baldo: { width: 0.116, lid: "#bf1f2a" },
  canarias: { width: 0.1195, lid: "#ecd004" },
};
/** Con la luz del estante, una etiqueta a pleno se ve lavada: así conserva sus colores. */
const INK = "#cfcfcf";
const HEIGHT = 0.2;
const DEPTH = 0.068;

/** Ancho del paquete con el que se midió la sombra. */
const SHADOW_WIDTH = 0.115;

/** De cerca se adelanta en el estante y muestra un costado. */
const FOCUS = { forward: 0.03, turn: 0.2 };

/** Volcado: la yerba resbala por el costado hasta el pico, y a medida que se vacía hay que inclinarlo más. */
const POUR_ANGLE = { full: -1.9, empty: -2.05 };
/** Por segundo: va más despacio que vuelve. */
const REACH = 1 / 1.05;
const RETURN = 1 / 0.8;
/** Del centro del mate a la punta del pico. La yerba sale con impulso y hace una curva. */
const TIP = { x: -0.021, y: 0.152 };
const REST_TURN = 0.22;

const { clamp, damp, lerp, smootherstep } = MathUtils;
const tip = new Vector3();
const from = new Vector3();

export function Pack({ id }: { id: PackId }) {
  const router = useRouter();
  const routes = useRoutes();
  const root = useRef<Group>(null);
  const filling = useRef<Mesh>(null);
  const corner = useRef<Mesh>(null);
  const mouth = useRef<Group>(null);
  const pose = useRef({ pour: 0, open: 0, sway: 0 });
  const isInUse = useGame((s) => isAtTable(s.station) && s.yerbaId === id);
  const isFocused = useGame((s) => s.station === "yerba" && s.yerbaId === id);
  const canFill = useGame((s) => s.session.phase === "yerba" && s.session.yerba < 1);
  const grab = useGrab(isInUse && canFill ? "echarYerba" : null);

  const size = useMemo<PackSize>(() => ({ width: PRINT[id].width, height: HEIGHT, depth: DEPTH }), [id]);
  const end = foldEnd(size);
  const spout = useMemo(() => spoutTip(size, new Vector3()), [size]);
  const yerba = usePhoto(`yerba-${findYerba(id)!.cut}`, 3);
  const [front, side, relief] = useTexture([
    `/packs/${id}-front.webp`,
    `/packs/${id}-side.webp`,
    "/textures/papel-normal.webp",
  ]);
  const paper = useMemo(() => packGeometry(size, id.length * 0.37 + id.charCodeAt(0)), [size, id]);
  const rim = useMemo(() => mouthGeometry(), []);
  const { printed, plain, inner } = useMemo(
    () => papers(id, front, side, relief),
    [id, front, side, relief],
  );
  useEffect(() => () => rim.dispose(), [rim]);

  useFrame(({ clock }, delta) => {
    if (!root.current || !filling.current || !corner.current || !mouth.current) return;
    const step = Math.min(delta, 0.1);
    const { held, session, flow } = useGame.getState();
    const { current } = pose;

    const isOpen = isInUse && (session.phase === "yerba" || session.phase === "forma");
    const open = damp(current.open, isOpen ? 1 : 0, 5, step);
    current.open = Math.abs(open - (isOpen ? 1 : 0)) < 0.002 ? (isOpen ? 1 : 0) : open;
    corner.current.visible = current.open < 0.02;
    mouth.current.visible = !corner.current.visible;
    // Lo último que se dibujó se anota en la misma malla: si se rehace, se vuelve a dibujar.
    if (mouth.current.visible && rim.userData.drawn !== current.open) {
      layOutMouth(rim, size, current.open);
      rim.userData.drawn = current.open;
    }

    if (!isInUse) {
      current.pour = 0;
      const [x, y, z] = PACK_SHELF[id];
      if (root.current.position.z > -1) root.current.position.set(x, y, z);
      const { forward, turn } = isFocused ? FOCUS : { forward: 0, turn: 0 };
      easeTo(root.current, [x, y, z + forward], [0, turn, 0], 5, step);
      return;
    }

    const isPouring = held?.action === "echarYerba";
    current.pour = clamp(current.pour + (isPouring ? REACH : -RETURN) * step, 0, 1);
    const [x, , z] = WORK.pack;
    // Una vez armado el mate, el paquete se corre para atrás y deja lugar.
    if (session.phase === "cebar") from.set(x - 0.02, TABLE_Y, z - 0.13);
    else from.copy(anchors.packRest);
    const { packRest } = anchors;
    packRest.set(damp(packRest.x, session.phase === "cebar" ? x - 0.02 : x, 5, step), TABLE_Y,
      damp(packRest.z, session.phase === "cebar" ? z - 0.13 : z, 5, step));

    // Primero se levanta y cruza; recién cuando está arriba del mate se vuelca.
    const carry = smootherstep(current.pour, 0, 0.78);
    const tipped = smootherstep(current.pour, 0.22, 1);
    const time = clock.elapsedTime;
    // La muñeca lo menea apenas, despacio, para que siga bajando.
    current.sway = damp(current.sway, flow > 0 && isPouring ? 1 : 0, 3, step);
    const sway = current.sway * (Math.sin(time * 5.2) * 0.013 + Math.sin(time * 8.3 + 1) * 0.005);
    const angle = lerp(POUR_ANGLE.full, POUR_ANGLE.empty, session.yerba) * tipped + sway;
    const turn = lerp(REST_TURN, 0.06, carry);
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];

    // Se lleva de la punta del pico: así no se corre mientras gira.
    const { mateSurface } = anchors;
    tip.set(packRest.x + spout.x, TABLE_Y + spout.y, packRest.z);
    tip.x = lerp(tip.x, mateSurface.x + TIP.x, carry);
    tip.y = lerp(tip.y, TABLE_Y + TIP.y, smootherstep(current.pour, 0.35, 1)) + Math.sin(carry * Math.PI) * 0.07;
    tip.z = lerp(tip.z, WORK.mate[2], carry);
    root.current.position.set(
      tip.x - (spout.x * cos - spout.y * sin),
      tip.y - (spout.x * sin + spout.y * cos) ,
      tip.z,
    );
    root.current.rotation.set(0, turn, angle, "YXZ");

    // La yerba de adentro se queda a nivel mientras el paquete se inclina.
    filling.current.rotation.set(-Math.PI / 2, clamp(-angle, 0, 0.24), 0);
    filling.current.visible = tipped < 0.5;

    root.current.updateMatrixWorld();
    anchors.packMouth.copy(spout).applyMatrix4(root.current.matrixWorld);
  });

  const isOnShelf = useGame((s) => s.station === "yerbas" || s.station === "yerba");
  const choose = useChoose(isOnShelf && !isFocused, () => {
    const { mateId } = useGame.getState();
    router.push(routes.yerba(resolveMateId(mateId ?? "argentino", findYerba(id)!), id));
  });

  const silhouette = useSilhouette(
    id, [root], isOnShelf ? !isFocused : isInUse && canFill, isOnShelf ? "pointer" : "grab",
  );

  return (
    <>
      <group ref={root} position={PACK_SHELF[id]} {...(isOnShelf ? choose : grab)} {...silhouette}>
        <mesh geometry={paper.body} material={printed} />
        <mesh geometry={paper.fold} material={plain} />
        <mesh ref={corner} geometry={paper.corner} material={plain} />
        <group ref={mouth} visible={false}>
          <mesh geometry={rim} material={plain} />
          <mesh geometry={rim} material={inner} />
          <mesh
            ref={filling}
            position={[(end + size.width / 2) / 2, HEIGHT - 0.009, 0]}
            rotation-x={-Math.PI / 2}
          >
            <planeGeometry args={[(size.width / 2 - end) * 0.95, size.depth * 0.92]} />
            <meshStandardMaterial {...yerba} roughness={1} />
          </mesh>
        </group>
        {isInUse && <HitArea radius={0.072} height={0.22} />}
      </group>
      {isInUse && <TableShadow name="paquete" of={root} reach={0.035} wide={size.width / SHADOW_WIDTH} />}
    </>
  );
}

function papers(id: PackId, front: Texture, side: Texture, relief: Texture) {
  for (const label of [front, side]) {
    label.colorSpace = SRGBColorSpace;
    label.anisotropy = 16;
  }
  const crumpled = (x: number, y: number, seed: number) => {
    const own = relief.clone();
    own.wrapS = own.wrapT = RepeatWrapping;
    own.repeat.set(x, y);
    // Cada marca tiene sus propias arrugas.
    own.offset.set(id.charCodeAt(0) * 0.137 + seed, id.length * 0.21 + seed);
    own.anisotropy = 8;
    own.needsUpdate = true;
    return own;
  };
  const paper = (map: Texture | null, normalMap: Texture, depth: number) =>
    new MeshPhysicalMaterial({
      map,
      color: map ? INK : PRINT[id].lid,
      normalMap,
      normalScale: new Vector2(depth, depth),
      roughness: 0.42,
      clearcoat: 0.3,
      clearcoatRoughness: 0.32,
      clearcoatNormalMap: normalMap,
      clearcoatNormalScale: new Vector2(depth, depth),
    });
  const face = paper(front, crumpled(0.9, 1.5, 0), 0.2);
  const edge = paper(side, crumpled(0.5, 1.5, 0.4), 0.24);
  const plain = paper(null, crumpled(1, 0.6, 0.7), 0.32);
  const inner = new MeshStandardMaterial({
    color: "#c9b48c",
    normalMap: crumpled(2, 0.5, 0.2),
    normalScale: new Vector2(0.4, 0.4),
    roughness: 0.85,
    side: BackSide,
  });
  return { printed: [edge, edge, plain, plain, face, face], plain, inner };
}
