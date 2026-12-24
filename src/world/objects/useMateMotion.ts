"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, Vector3, type Camera, type Group } from "three";
import type { MateId } from "@/domain/catalog";
import { REACH_SECONDS } from "@/game/flow";
import { sipAt } from "@/game/sip";
import { useGame } from "@/game/store";
import { isStrawIn, moveStraw, STRAW_OUT, strawFor, strawStage, type Straw } from "@/game/straw";
import { turntables } from "@/game/turntable";
import { isAtTable } from "@/game/types";
import { STRAW_STAGE } from "../camera/shots";
import { VESSELS } from "../geometry/vessels";
import { anchors, MATE_DISPLAY, TABLE_Y, WORK } from "../layout";
import { handAt } from "../molding";
import { BESIDE, createStrawPose, stageHeight, strawTrace } from "../strawPose";
import { SEATS } from "../straws";
import { markLanding } from "./landing";

const { damp } = MathUtils;
const TAU = Math.PI * 2;

/** Cuánto se corren los otros mates cuando se mira uno de cerca. */
const ASIDE = 0.34;
/** Y cuánto se corre el propio para atrás cuando se mira la bombilla. */
const BEHIND = { x: -0.02, z: 0.09 };
/** Lo que sube y se corre al inclinarlo: gira alrededor del medio y no toca la mesa. */
const IN_HAND = { x: 0.034, y: 0.05 };
/** Al tomar: a cuántos metros de los ojos queda, y cuánto más abajo del centro. */
const AT_MOUTH = { near: 0.4, nearOnPhone: 0.56, below: 0.06 };
/** Cuánto se vuelca para tomar, y con cada chupada, en radianes. */
const SIP_TILT = { rest: 0.38, sucking: 0.45 };

const forward = new Vector3();
const goal = new Vector3();
const stage = new Vector3();

/** Lo acerca a la cara: abajo del centro de lo que ve la cámara. */
function goToMouth(camera: Camera, isPhone: boolean) {
  camera.getWorldDirection(forward);
  goal.copy(camera.position).addScaledVector(forward, isPhone ? AT_MOUTH.nearOnPhone : AT_MOUTH.near);
  goal.y -= AT_MOUTH.below;
}

/** Su lugar en la mesa, que cambia según a qué se le esté prestando atención. */
function goToPlace(id: MateId) {
  const { station, mateId, subject } = useGame.getState();
  const isChosen = mateId === id;
  goal.set(...(isAtTable(station) && isChosen ? WORK.mate : MATE_DISPLAY[id]));
  if (station !== "mate" || !mateId) return;
  if (!isChosen) goal.x += Math.sign(goal.x - MATE_DISPLAY[mateId][0]) * ASIDE;
  else if (subject === "bombilla") {
    goal.x += BEHIND.x;
    goal.z -= BEHIND.z;
  }
}

/** Mueve un mate y su bombilla: la mesa, la mano que lo inclina, la boca y la vista de cerca. */
export function useMateMotion(id: MateId) {
  const body = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const seat = useRef<Group>(null);
  const straw = useRef<Group>(null);
  const strawShade = useRef<Group>(null);
  /** En la mesa, la del juego; al irse, cada mate guarda la suya. */
  const moving = useRef<Straw>(STRAW_OUT);
  /** De 0 a 1, cuánto se levantó la bombilla para mirarla. */
  const shown = useRef(0);
  /** De 0 a 1, cuánto se levantó el mate para armar la montañita. */
  const lifted = useRef(0);
  /** Dónde está el mate, sin contar lo que se mueve al inclinarlo. */
  const spot = useRef(new Vector3(...MATE_DISPLAY[id]));
  const placeStraw = useMemo(() => createStrawPose(id), [id]);

  useFrame(({ camera, size }, delta) => {
    if (!body.current || !tilt.current || !seat.current) return;
    if (!straw.current || !strawShade.current) return;
    const step = Math.min(delta, 0.1);
    const { held, session, station, mateId, aim, subject, straw: chosenStraw } = useGame.getState();
    const isWorking = isAtTable(station) && mateId === id;
    const isFocused = station === "mate" && mateId === id;
    const isSipping = isWorking && held?.action === "tomar";
    const isSucking = isSipping && sipAt(held.elapsed - REACH_SECONDS).isSucking;
    const speed = isSipping ? 4.5 : 6;

    if (isSipping) goToMouth(camera, size.width < size.height);
    else goToPlace(id);
    const position = spot.current;
    position.set(
      damp(position.x, goal.x, speed, step),
      damp(position.y, goal.y, speed, step),
      damp(position.z, goal.z, speed, step),
    );

    // Para la montañita se levanta y se inclina, y la yerba cae hacia ese lado.
    const { molding } = strawStage(moving.current);
    const inHand = handAt(molding ?? 0);
    const handSpeed = molding === null ? 7 : 40;
    const { rotation: hand } = body.current;
    hand.z = damp(hand.z, inHand.lean, handSpeed, step);
    // Al tomar se vuelca apenas, y con cada chupada un poquito más.
    const sipTilt = isSucking ? SIP_TILT.sucking : SIP_TILT.rest;
    hand.x = damp(hand.x, isSipping ? sipTilt : 0, speed, step);
    lifted.current = damp(lifted.current, inHand.raised, handSpeed, step);
    body.current.position.set(
      position.x + IN_HAND.x * lifted.current,
      position.y + IN_HAND.y * lifted.current,
      position.z,
    );

    // La bombilla gira hacia quien mira. De cerca, manda el dedo; al soltarlo vuelve por el
    // camino más corto, sin desandar las vueltas.
    const { rotation: spin } = tilt.current;
    const rest = isSipping ? -SEATS[id].turn - Math.PI / 2 : 0;
    spin.y = isFocused
      ? damp(spin.y, turntables.mate.yaw, 24, step)
      : damp(spin.y, rest + Math.round((spin.y - rest) / TAU) * TAU, speed, step);

    // La bombilla espera al lado, apoyada en la mesa, y entra después de acomodar la yerba.
    moving.current = isWorking ? chosenStraw : moveStraw(strawFor(moving.current, null), step);
    // De cerca se la puede levantar para girarla.
    shown.current = damp(shown.current, isFocused && subject === "bombilla" ? 1 : 0, 6, step);
    if (shown.current < 0.001) shown.current = 0;
    const [displayX, , displayZ] = MATE_DISPLAY[id];
    stage.set(displayX + STRAW_STAGE.x, TABLE_Y + stageHeight(id), displayZ + STRAW_STAGE.z);
    placeStraw(straw.current, seat.current, position, {
      straw: moving.current,
      shown: shown.current,
      stage,
      yaw: turntables.bombilla.yaw,
      lift: turntables.bombilla.lift,
    });

    // Su sombra queda en la mesa y se va perdiendo a medida que se levanta.
    const taken = isStrawIn(moving.current) ? 1 : Math.min(1, strawStage(moving.current).approach * 2.4);
    const shadeY = TABLE_Y + Math.max(taken, shown.current) * 0.2;
    strawShade.current.position.set(position.x + BESIDE.x, shadeY, position.z + BESIDE.z);

    if (!isWorking) return;
    anchors.mateTop.set(0, VESSELS[id].mouthY - 0.012, 0).applyMatrix4(body.current.matrixWorld);
    markLanding(id, { session, aim, mound: strawTrace(chosenStraw, id).mound }, step);
  });

  return { body, tilt, seat, straw, strawShade, moving };
}
