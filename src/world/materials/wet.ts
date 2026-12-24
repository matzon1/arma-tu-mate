import { Color, MeshPhysicalMaterial, Vector2, Vector3, type Texture } from "three";
import { AREA } from "../puddle";
import { mirror } from "./baked";

export interface PuddleUniforms {
  uWater: { value: Texture };
  uTint: { value: Color };
  /** Cuánto tapa la madera: poco el agua, bastante el jugo. */
  uBody: { value: number };
  /** Dónde pega el chorro (x, z) y con cuánta fuerza. */
  uSplash: { value: Vector3 };
  uTime: { value: number };
}

const HEAD = /* glsl */ `
uniform sampler2D uWater, uMirror;
uniform vec2 uTexel;
uniform vec3 uTint, uSplash;
uniform float uBody, uTime;
varying vec2 vSpot, vPlace;
varying vec4 vMirror;
// Alto del agua, suavizado: la grilla no se tiene que notar.
float waterAt(vec2 at) {
  float sum = 0.0;
  for (int i = -1; i <= 1; i++)
    for (int j = -1; j <= 1; j++)
      sum += float((2 - abs(i)) * (2 - abs(j))) * texture2D(uWater, at + vec2(i, j) * 1.25 * uTexel).r;
  return sum / 16.0;
}
float filmAt(vec2 at) { return smoothstep(0.3, 1.15, waterAt(at)); }`;

/** Película de líquido sobre la madera: la oscurece y refleja la cocina. */
export function puddleMaterial(uniforms: PuddleUniforms) {
  const material = new MeshPhysicalMaterial({
    roughness: 0.04,
    ior: 1.33,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, mirror, {
      uTexel: { value: new Vector2(1 / AREA.cols, 1 / AREA.rows) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uMirrorMatrix;\nvarying vec2 vSpot, vPlace;\nvarying vec4 vMirror;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSpot = uv;
        vec4 placed = modelMatrix * vec4(position, 1.0);
        vPlace = placed.xz;
        vMirror = uMirrorMatrix * placed;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float film = filmAt(vSpot);
        if (film < 0.01) discard;
        diffuseColor.rgb = uTint;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec2 slope = vec2(
          filmAt(vSpot + vec2(uTexel.x, 0.0)) - filmAt(vSpot - vec2(uTexel.x, 0.0)),
          filmAt(vSpot + vec2(0.0, uTexel.y)) - filmAt(vSpot - vec2(0.0, uTexel.y))) * 0.42;
        vec2 away = vPlace - uSplash.xy;
        float far = length(away);
        slope += (away / max(far, 1e-3)) * sin(far * 420.0 - uTime * 38.0) * exp(-far * 26.0) * 0.16 * uSplash.z;
        vec3 wave = normalize(vec3(-slope.x, 1.0, -slope.y));
        normal = normalize((viewMatrix * vec4(wave, 0.0)).xyz);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
        vec4 seen = textureLod(uMirror, vMirror.xy / vMirror.w + wave.xz * vec2(0.12, -0.12), 0.8);
        vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
        outgoingLight += mix(vec3(0.0), seen.rgb * fresnel - shine * 0.6, seen.a);
        diffuseColor.a = film * clamp(uBody + dot(shine, vec3(0.333)) * 1.1 + fresnel * 0.5, 0.0, 1.0);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "puddle";
  return material;
}
