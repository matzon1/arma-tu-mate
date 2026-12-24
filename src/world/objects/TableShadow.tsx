"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, MultiplyBlending, SRGBColorSpace, Vector2, Vector3, type Group, type Mesh, type MeshBasicMaterial, type Object3D } from "three";
import { TABLE_Y } from "../layout";

export type ShadowName =
  | "bombilla-camionera" | "bombilla-terere" | "bombilla-tradicional"
  | "argentino" | "base" | "camionero" | "jarra" | "medialunas" | "paquete" | "patas" | "pava" | "tapon" | "taza" | "termo" | "terere";

/** Metros que cubre cada foto de sombra; igual que `SIDE` en `blender/sombras.py`. */
const SIDE = 0.64;
/** Los vidrios dejan pasar luz también por debajo. */
const CLEAR: ReadonlySet<ShadowName> = new Set(["jarra", "terere"]);
const where = new Vector3();

/** 1 apoyado; 0 en el aire o volcado. */
const contact = (lift: number, object: Object3D, reach = 0.06) =>
  (1 - MathUtils.smoothstep(lift, 0, reach)) * (1 - MathUtils.smoothstep(Math.abs(object.rotation.z), 0.1, 0.7));

/** Sombra de apoyo, medida en Blender. Se agranda y se borra cuando el objeto se levanta. */
interface TableShadowProps {
  name: ShadowName;
  of: RefObject<Group | null>;
  /** Pieza apoyada encima, que ya trae la sombra de las dos juntas. */
  without?: RefObject<Group | null>;
  /** La sombra gira junto con esto. */
  turning?: RefObject<Group | null>;
  /** Metros que tiene que subir para que no quede sombra. */
  reach?: number;
  /** Si es más angosto o más ancho que el que se midió. */
  wide?: number;
  order?: number;
}

export function TableShadow({ name, of, without, turning, reach, wide = 1, order = 0 }: TableShadowProps) {
  const mesh = useRef<Mesh>(null);
  const map = useTexture(`/luz/sombra-${name}.webp`, (texture) => {
    texture.colorSpace = SRGBColorSpace;
  });
  useFrame(() => {
    if (!mesh.current || !of.current) return;
    of.current.getWorldPosition(where);
    const lift = where.y - TABLE_Y;
    const isOver = Math.abs(where.x) < 0.8 && Math.abs(where.z) < 0.45 && lift > -0.02;
    let strength = isOver ? contact(lift, of.current, reach) : 0;
    if (without?.current) strength *= 1 - contact(without.current.position.y - TABLE_Y, without.current, reach);
    mesh.current.visible = strength > 0.01;
    if (!mesh.current.visible) return;
    mesh.current.position.set(where.x, TABLE_Y + 0.0006 + order * 0.0001, where.z);
    mesh.current.scale.setScalar(1 + lift * 2);
    mesh.current.scale.x *= wide;
    if (turning?.current) mesh.current.rotation.z = turning.current.rotation.y;
    const { fade } = (mesh.current.material as MeshBasicMaterial).userData as { fade?: { value: Vector2 } };
    // Apenas hay aire abajo entra luz: lo más oscuro es lo primero que se pierde.
    fade?.value.set(strength, Math.max(CLEAR.has(name) ? 0.55 : 0, Math.min(0.75, lift * 20)));
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} renderOrder={-10 + order}>
      <planeGeometry args={[SIDE, SIDE]} />
      <meshBasicMaterial
        map={map}
        transparent
        premultipliedAlpha
        blending={MultiplyBlending}
        depthWrite={false}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={-2}
        onBeforeCompile={onlyFade}
        customProgramCacheKey={() => "shadow"}
      />
    </mesh>
  );
}

/** `fade`: cuánta sombra se ve (sin nada queda blanco, que multiplicando no cambia) y su tono más oscuro. */
function onlyFade(this: MeshBasicMaterial, shader: Parameters<MeshBasicMaterial["onBeforeCompile"]>[0]) {
  this.userData.fade ??= { value: new Vector2(1, 0) };
  shader.uniforms.fade = this.userData.fade;
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform vec2 fade;")
    .replace("#include <map_fragment>", `#include <map_fragment>
      diffuseColor.rgb = mix(vec3(1.0), max(pow(diffuseColor.rgb, vec3(1.5)), fade.y), fade.x);`);
}
