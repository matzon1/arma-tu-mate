import { Matrix4, type MeshStandardMaterial, type Texture } from "three";

/** Radiancia máxima del mapa; igual que `RANGE` en `blender/hornear.py`. */
const RANGE = 4;

/** Lo que se refleja en la tapa de la mesa. Lo actualiza `TableReflection`. */
export const mirror = {
  uMirror: { value: null as Texture | null },
  uMirrorMatrix: { value: new Matrix4() },
};

/** Reflejo desparramado hacia el observador, como en una madera satinada. */
const MIRROR = /* glsl */ `
  vec2 spot = vMirror.xy / vMirror.w;
  vec4 seen = vec4(0.0);
  float total = 0.0;
  for (int i = -5; i <= 5; i++) {
    float step = float(i) / 5.0;
    float weight = exp(-step * step * 2.2);
    seen += weight * textureLod(uMirror, spot + vec2(0.0, step * 0.045), 2.6);
    total += weight;
  }
  seen /= total;
  sheen = sheen * (1.0 - seen.a) + seen.rgb;`;

/**
 * Superficie fija de la casa: la luz viene calculada de Blender.
 * Del entorno solo toma el brillo, apagado donde no llega luz, y la dirección
 * para que el relieve se note.
 */
export function bakeInto(material: MeshStandardMaterial, light: Texture, reflects = false) {
  material.lightMap = light;
  material.onBeforeCompile = (shader) => {
    if (reflects) {
      Object.assign(shader.uniforms, mirror);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 uMirrorMatrix;\nvarying vec4 vMirror;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvMirror = uMirrorMatrix * modelMatrix * vec4(position, 1.0);",
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uMirror;\nvarying vec4 vMirror;",
      );
    }
    // El entorno de three desparrama de más en ángulo rasante: se lee más nítido.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_maps>",
      /* glsl */ `
      vec3 baked = texture2D(lightMap, vLightMapUv).rgb;
      baked = baked * baked * baked * ${RANGE.toFixed(1)};
      #ifdef USE_ENVMAP
      const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
      float bumped = dot(getIBLIrradiance(geometryNormal), LUMA);
      float plain = dot(getIBLIrradiance(nonPerturbedNormal), LUMA);
      irradiance += baked * PI * mix(1.0, clamp(bumped / max(plain, 1e-4), 0.4, 1.7), 0.5);
      // Con el relieve entero, las juntas finas de los tablones titilan.
      vec3 even = normalize(mix(nonPerturbedNormal, geometryNormal, 0.35));
      vec3 sheen = getIBLRadiance(geometryViewDir, even, material.roughness * 0.55);
      ${reflects ? MIRROR : ""}
      radiance += sheen * clamp(dot(baked, LUMA) * 5.0, 0.0, 1.0) * 0.5;
      #else
      irradiance += baked * PI;
      #endif`,
    );
  };
  material.customProgramCacheKey = () => (reflects ? "baked-mirror" : "baked");
}
