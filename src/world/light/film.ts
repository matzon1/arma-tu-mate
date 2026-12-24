import { Effect } from "postprocessing";
import { ShaderChunk, Uniform } from "three";

/**
 * Revelado de la imagen: la misma curva AgX con la que se calculó la luz en Blender,
 * con su contraste medio-alto. Las dos constantes salen de comparar 1500 colores con
 * Blender (error medio: 1 %). Lo usan el posprocesado y, en celulares, el dibujo directo.
 */
const PIVOT = "0.6141";
const CONTRAST = "1.1631";

const FILM = /* glsl */ `
vec3 film(vec3 color, float exposure) {
  const mat3 toWide = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  const mat3 fromWide = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  const mat3 inset = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995,
    0.0951212405381588, 0.761241990602591, 0.0767994186031903,
    0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 outset = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826,
    -0.11060664309660323, 1.157823702216272, -0.11060664309660294,
    -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  color = inset * (toWide * (color * exposure));
  color = (log2(max(color, 1e-10)) + 12.47393) / 16.5;
  color = clamp((color - ${PIVOT}) * ${CONTRAST} + ${PIVOT}, 0.0, 1.0);
  vec3 x2 = color * color;
  vec3 x4 = x2 * x2;
  color = 15.5 * x4 * x2 - 40.14 * x4 * color + 31.96 * x4 - 6.868 * x2 * color
    + 0.4298 * x2 + 0.1191 * color - 0.00232;
  color = pow(max(color, 0.0), vec3(1.1));
  color = pow(max(outset * color, 0.0), vec3(2.2));
  return clamp(fromWide * color, 0.0, 1.0);
}`;

export const EXPOSURE = 1.12;

ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `${FILM}\nvec3 CustomToneMapping( vec3 color ) { return film(color, toneMappingExposure); }`,
);

/** Un reflejo muchísimo más brillante que su borde se ve dentado: se comprime antes de suavizar. */
ShaderChunk.opaque_fragment = ShaderChunk.opaque_fragment.replace(
  "vec4( outgoingLight,",
  "vec4( outgoingLight / max(1.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / 3.5),",
);

/** Revelado con viñeta suave y grano finísimo, que además disimula los escalones de color. */
export class FilmEffect extends Effect {
  constructor() {
    super(
      "FilmEffect",
      `uniform float exposure;
      ${FILM}
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 away = (uv - 0.5) * vec2(1.0, 0.85);
        float corner = smoothstep(0.30, 0.78, length(away));
        vec3 color = film(inputColor.rgb * (1.0 - 0.28 * corner), exposure);
        // El grano se suma como lo ve el ojo: parejo en sombras y luces.
        color = pow(color, vec3(1.0 / 2.2));
        color += (grain(uv * resolution + fract(time) * 61.0) - 0.5) * 0.012;
        outputColor = vec4(pow(max(color, 0.0), vec3(2.2)), inputColor.a);
      }`,
      { uniforms: new Map([["exposure", new Uniform(EXPOSURE)]]) },
    );
  }
}
