"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector2, Vector3 } from "three";
import { useGame } from "@/game/store";
import { turntables } from "@/game/turntable";
import { shotFor, type Shot } from "./shots";

const { damp, degToRad } = MathUtils;
/** Cuánto acompaña la cámara al puntero, en grados. */
const SWAY = 2.2;
/** Ancho de la ficha con su margen, y alto de un celular acostado: igual que en `Overlay`. */
const CARD_PX = 452;
const SHORT_PX = 500;

interface Pose {
  target: Vector3;
  /** Azimut, elevación y distancia. */
  orbit: Vector3;
  /** Corrimiento de la imagen, en partes de la pantalla. */
  shift: Vector2;
}

/** Qué parte de la pantalla dejan libre los paneles y cuánto hay que correr la imagen. */
function freeArea({ panel }: Shot, width: number, height: number) {
  const isTall = height > width;
  const isShort = !isTall && height <= SHORT_PX;
  if (panel === "dock" && !isShort)
    return isTall ? { shift: [0, 0.17], free: [1, 0.46] } : { shift: [0, 0.11], free: [1, 0.69] };
  if (panel === "bottom" || (panel !== "card" && !isShort)) return { shift: [0, isTall ? 0.13 : 0.11], free: [1, 1] };
  if (isTall) return { shift: [0, 0.22], free: [1, 0.46] };
  const card = Math.min(CARD_PX / width, 0.5);
  // Un mate de cerca llega hasta arriba: baja un poco para no meterse bajo el título.
  return { shift: [card / 2, panel === "dock" ? -0.05 : 0], free: [1 - card, 0.94] };
}

/** Lleva la cámara de una estación a otra y la adapta a cualquier pantalla. */
export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const current = useRef<Pose | null>(null);

  useEffect(
    () => () => {
      if (camera instanceof PerspectiveCamera) camera.clearViewOffset();
    },
    [camera],
  );

  useFrame(({ pointer, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const game = useGame.getState();
    const shot = shotFor(game);
    const isTurning = game.station === "mate";
    const lift = game.subject === "mate" ? turntables.mate.lift : 0;
    const { shift, free } = freeArea(shot, size.width, size.height);
    const half = Math.tan(degToRad(camera.fov / 2));
    const [w, h] = shot.fit;
    const distance =
      Math.max(h / (half * free[1]), w / (half * (size.width / size.height) * free[0])) * 1.22;
    const isCalm =
      isTurning || game.held !== null || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const azimuth = shot.azimuth + (isCalm ? 0 : pointer.x * SWAY);
    const elevation =
      shot.elevation + (isTurning ? lift : isCalm ? 0 : -pointer.y * SWAY * 0.5);

    current.current ??= {
      target: new Vector3(...shot.target),
      orbit: new Vector3(azimuth, elevation, distance),
      shift: new Vector2(...shift),
    };
    const { target, orbit, shift: moved } = current.current;
    const step = Math.min(delta, 0.1);
    target.set(
      damp(target.x, shot.target[0], 2.6, step),
      damp(target.y, shot.target[1], 2.6, step),
      damp(target.z, shot.target[2], 2.6, step),
    );
    orbit.set(
      damp(orbit.x, azimuth, 2.6, step),
      damp(orbit.y, elevation, isTurning ? 6 : 2.6, step),
      damp(orbit.z, distance, 2.6, step),
    );
    moved.set(damp(moved.x, shift[0], 2.6, step), damp(moved.y, shift[1], 2.6, step));
    camera.setViewOffset(
      size.width, size.height,
      moved.x * size.width, moved.y * size.height,
      size.width, size.height,
    );

    const a = degToRad(orbit.x);
    const e = degToRad(orbit.y);
    camera.position.set(
      target.x + Math.sin(a) * Math.cos(e) * orbit.z,
      target.y + Math.sin(e) * orbit.z,
      target.z + Math.cos(a) * Math.cos(e) * orbit.z,
    );
    camera.lookAt(target);
  });
  return null;
}
