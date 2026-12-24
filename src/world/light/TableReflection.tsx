"use client";

import { useFBO } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  PerspectiveCamera,
  Vector3,
  type Group,
} from "three";
import { TABLE_Y } from "../layout";
import { mirror } from "../materials/baked";

/** De coordenadas de cámara a coordenadas de textura. */
const TO_UV = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const ahead = new Vector3();
const up = new Vector3();
const flip = (point: Vector3, height: number) => point.setY(2 * height - point.y);

/** Dibuja lo que está sobre la mesa, visto desde abajo, para que la madera lo refleje. */
export function TableReflection({ without }: { without: RefObject<Group | null> }) {
  const target = useFBO(640, 400, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  const below = useMemo(() => new PerspectiveCamera(), []);

  useEffect(() => {
    mirror.uMirror.value = target.texture;
    return () => {
      mirror.uMirror.value = null;
    };
  }, [target]);

  useFrame(({ gl, scene, camera }) => {
    const room = without.current;
    if (!room) return;
    camera.updateMatrixWorld();
    ahead.set(0, 0, -1).applyMatrix4(camera.matrixWorld);
    up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    flip(below.position.setFromMatrixPosition(camera.matrixWorld), TABLE_Y);
    below.up.set(up.x, -up.y, up.z);
    below.lookAt(flip(ahead, TABLE_Y));
    below.updateMatrixWorld();
    below.projectionMatrix.copy(camera.projectionMatrix);
    below.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirror.uMirrorMatrix.value.copy(TO_UV).multiply(below.projectionMatrix).multiply(below.matrixWorldInverse);

    room.visible = false;
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, below);
    gl.setRenderTarget(null);
    room.visible = true;
  });
  return null;
}
