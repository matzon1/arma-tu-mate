"use client";

import { useTexture } from "@react-three/drei";
import { useMemo } from "react";
import {
  Color,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  type Vector3,
} from "three";
import type { YerbaCut } from "@/domain/catalog";
import type { BitShape } from "../geometry/leaf";

interface Look {
  /** Metros que cubre la foto. */
  tile: number;
  colors: string[];
  /** Lo que se ve suelto arriba: cuántos, largo mínimo y máximo, y ancho respecto del largo. */
  bits: { shape: BitShape; count: number; size: readonly [number, number]; width: number }[];
  /** Alto de los montoncitos. */
  clump: number;
}

/** Las dos moliendas, y la del vaso: la misma gruesa, pero abierta por el frío y pegada al vidrio. */
export type YerbaLook = YerbaCut | "vaso";

/** Aspecto de cada una. Medidas en metros. */
export const CUTS: Record<YerbaLook, Look> = {
  fina: {
    tile: 0.026,
    colors: ["#a59d58", "#b3a968", "#94904c", "#bfb47c", "#868541", "#aaa15f"],
    bits: [
      { shape: "polvo", count: 2600, size: [0.00025, 0.0007], width: 0.9 },
      { shape: "esquirla", count: 1500, size: [0.0005, 0.0014], width: 0.9 },
      { shape: "hoja", count: 620, size: [0.0007, 0.0019], width: 0.85 },
      { shape: "astilla", count: 420, size: [0.0009, 0.0026], width: 0.6 },
      { shape: "palo", count: 9, size: [0.0018, 0.0036], width: 0.16 },
    ],
    clump: 0.0016,
  },
  gruesa: {
    tile: 0.046,
    colors: ["#8b8545", "#9d944f", "#ada25d", "#7b783b", "#bcae70", "#6d6d34", "#959050"],
    bits: [
      { shape: "polvo", count: 1900, size: [0.0003, 0.0009], width: 0.9 },
      { shape: "esquirla", count: 1350, size: [0.0008, 0.0022], width: 0.9 },
      { shape: "hoja", count: 1200, size: [0.0013, 0.0044], width: 0.8 },
      { shape: "astilla", count: 700, size: [0.0016, 0.0054], width: 0.62 },
      { shape: "palo", count: 62, size: [0.004, 0.0105], width: 0.13 },
    ],
    clump: 0.0015,
  },
  vaso: {
    tile: 0.1325,
    colors: ["#7f8a3f", "#949a50", "#6b7734", "#a9a765", "#5c6a2e", "#8a8c46", "#b4ac70"],
    bits: [
      { shape: "polvo", count: 1300, size: [0.0004, 0.0011], width: 0.9 },
      { shape: "esquirla", count: 1500, size: [0.0011, 0.003], width: 0.9 },
      { shape: "hoja", count: 1500, size: [0.0019, 0.0064], width: 0.72 },
      { shape: "astilla", count: 800, size: [0.002, 0.0068], width: 0.55 },
      { shape: "palo", count: 60, size: [0.005, 0.0135], width: 0.095 },
    ],
    clump: 0.0017,
  },
};
export const STICK_COLORS = ["#cdb67c", "#bda566", "#ae945a", "#d8c690"];

type Name = `yerba-${YerbaLook}` | "espuma" | "espumita";

/** Texturas fotografiadas en Blender (`blender/yerba.py`, `terere.py` y `espuma.py`). */
export function usePhoto(name: Name, repeat = 1) {
  const [color, normal] = useTexture([
    `/textures/${name}-color.webp`,
    `/textures/${name}-normal.webp`,
  ]);
  return useMemo(() => {
    const prepare = (texture: Texture) => {
      const own = texture.clone();
      own.wrapS = own.wrapT = RepeatWrapping;
      own.repeat.setScalar(repeat);
      own.anisotropy = 16;
      own.needsUpdate = true;
      return own;
    };
    const map = prepare(color);
    map.colorSpace = SRGBColorSpace;
    return { map, normalMap: prepare(normal) };
  }, [color, normal, repeat]);
}

export type Photo = ReturnType<typeof usePhoto>;

/** Lo que cambia mientras se toma: compartido por la superficie y los pedacitos. */
export interface WetUniforms {
  uWet: { value: Color };
  /** Cuánto se mojó, de 0 a 1, y hasta qué altura. */
  uSoak: { value: number };
  uReach: { value: number };
  /** Jugo que se mete entre las hojas: cantidad (0 a 1), fondo y tope de la yerba. */
  uJuiceFill: { value: Vector3 };
}

/** Jugo de naranja a trasluz, y cómo tiñe las hojas. */
export const JUICE = new Color("#f0930f");
const JUICE_STAIN = new Color("#ffe9a4");

/**
 * Yerba que se moja por zonas y recibe la luz por la boca del mate.
 * Atributo `state`: x = altura, con un desnivel para que el borde mojado no sea una raya;
 * y = cuánta luz le llega. Así, al subir o bajar el agua no hay que recalcular nada.
 */
export function wettable(material: MeshStandardMaterial, uniforms: WetUniforms, juice = false) {
  if (juice) material.defines = { ...material.defines, HAS_JUICE: "" };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      uJuice: { value: JUICE },
      uStain: { value: JUICE_STAIN },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 state;\nvarying vec2 vState;\nvarying float vHeight;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vState = state;
        vHeight = transformed.y;
        #ifdef USE_INSTANCING
          vHeight = (instanceMatrix * vec4(transformed, 1.0)).y;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vState;
        varying float vHeight;
        uniform vec3 uWet, uJuice, uStain;
        uniform float uSoak, uReach;
        uniform vec3 uJuiceFill;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float soaked = uSoak * (1.0 - smoothstep(uReach, uReach + 0.0035, vState.x));
        #ifdef HAS_JUICE
          // El jugo se ve donde la foto es oscura: los huecos entre hoja y hoja.
          float shine = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          // Baja filtrándose: con poco, queda más cargado abajo y se pierde hacia arriba.
          float height = (vHeight - uJuiceFill.y) / (uJuiceFill.z - uJuiceFill.y);
          float juice = smoothstep(0.0, 1.0, uJuiceFill.x * 2.7 - height + 0.15 - shine);
          float gap = 0.0, pool = 0.5;
          #ifdef USE_MAP
            // Entre montoncitos se junta más jugo que entre dos hojas pegadas.
            float around = dot(texture2D(map, vMapUv, 3.5).rgb, vec3(0.2126, 0.7152, 0.0722));
            pool = 1.0 - smoothstep(0.115, 0.195, around);
            gap = 1.0 - smoothstep(0.05, 0.235, shine);
          #endif
          vec3 leaf = diffuseColor.rgb * mix(mix(vec3(1.0), uWet * 1.7, soaked), uStain, juice);
          diffuseColor.rgb =
            mix(leaf, uJuice * (0.58 + 0.5 * pool), juice * (0.13 + gap * (0.34 + 0.5 * pool)));
        #else
          diffuseColor.rgb *= mix(vec3(1.0), uWet, soaked);
        #endif`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, soaked);",
      )
      .replace(
        "#include <aomap_fragment>",
        "reflectedLight.indirectDiffuse *= vState.y;\nreflectedLight.indirectSpecular *= vState.y * vState.y * 0.4;",
      );
  };
  material.customProgramCacheKey = () => (juice ? "wettable-juice" : "wettable");
  return material;
}
