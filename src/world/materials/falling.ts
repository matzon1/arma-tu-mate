import type { MeshStandardMaterial, Texture, Vector3 } from "three";
import { FALL, TRAIL } from "../fall";

/** Lo que cambia en cada cuadro: compartido por el cordón de yerba y las hojitas. */
export interface FallUniforms {
  uTime: { value: number };
  /** Memoria del pico; ver `createTrail`. */
  uTrail: { value: Float32Array };
  uSince: { value: number };
  /** Punta del montoncito donde cae. */
  uTo: { value: Vector3 };
  /** Boca del mate: para abajo llega menos luz. */
  uMouthY: { value: number };
}

const f = (n: number) => n.toFixed(5);

/** Dónde está algo que salió hace `age` segundos. Lo usan los dos materiales. */
const PATH = /* glsl */ `
uniform float uTime, uSince, uMouthY;
uniform vec4 uTrail[${TRAIL.samples}];
uniform vec3 uTo;
varying float vShade;

const vec2 EXIT = vec2(${f(FALL.exit.x)}, ${f(FALL.exit.y)});
const float SLIDE = ${f(FALL.slide.seconds)};

vec4 trailAt(float age) {
  if (age < uSince) return mix(uTrail[0], uTrail[1], age / max(uSince, 1e-4));
  float at = min((age - uSince) / ${f(TRAIL.step)}, ${f(TRAIL.samples - 3)});
  int i = int(at);
  return mix(uTrail[i + 1], uTrail[i + 2], fract(at));
}

float fallTime(float drop, float speed) {
  return (sqrt(speed * speed + ${f(2 * FALL.gravity)} * max(drop, 0.0)) - speed) / ${f(FALL.gravity)};
}

/** Antes de soltarse, resbala por la canaleta del pico cada vez más rápido. */
vec3 slideAt(vec3 from, float age) {
  float back = (1.0 - pow(age / SLIDE, 1.7)) * ${f(FALL.slide.meters)};
  return from - vec3(normalize(EXIT) * back, 0.0) + vec3(0.0, 0.0012, 0.0);
}

/** En el aire. \`total\`: lo que tarda en llegar; devuelve también la velocidad. */
vec3 flyAt(vec3 from, float t, float total, float push, out vec3 speed) {
  vec2 exit = EXIT * push;
  float drift = uTo.x - (from.x + exit.x * total);
  speed = vec3(exit.x + drift / total, exit.y - ${f(FALL.gravity)} * t, (uTo.z - from.z) / total);
  return from + vec3(speed.x * t, exit.y * t - ${f(FALL.gravity / 2)} * t * t, speed.z * t);
}

float shadeAt(float y) {
  return mix(0.42, 1.0, smoothstep(uMouthY - 0.062, uMouthY + 0.004, y));
}
`;

const SHADE = `#include <color_fragment>\ndiffuseColor.rgb *= vShade;`;

/**
 * Hojitas sueltas. Atributos por copia: \`seed\` = momento en que sale, lugar a lo ancho y a lo
 * hondo del chorro (de -1 a 1) y empuje; \`trait\` = lo liviana que es y para dónde gira.
 */
export function fallingLeaves(material: MeshStandardMaterial, uniforms: FallUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        ${PATH}
        attribute vec4 seed;
        attribute vec2 trait;

        vec3 tumble(vec3 v, vec3 axis, float angle) {
          float c = cos(angle);
          return v * c + cross(axis, v) * sin(angle) + axis * dot(axis, v) * (1.0 - c);
        }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        float cycle = uTime / ${f(FALL.period)} + seed.x;
        float age = fract(cycle) * ${f(FALL.period)};
        vec4 born = trailAt(age);
        // En cada vuelta sale o no según el caudal que había en ese momento.
        float luck = fract(trait.y / 6.3 + floor(cycle) * 0.618034);
        float size = born.w * 0.98 > luck ? 1.0 : 0.0;

        float push = 1.0 + 0.1 * seed.w;
        float spread = 0.0072 + 0.0052 * trait.x;
        vec2 offset = vec2(seed.z * 0.72, seed.y) * spread;
        float ground = uTo.y - length(offset) * 0.42;
        float total = max(0.02, fallTime(born.y - ground, -EXIT.y * push));
        float t = age - SLIDE;
        vec3 place;
        vec3 streak = vec3(0.0);
        float angle = trait.y;
        if (t < 0.0) {
          place = slideAt(born.xyz, age);
          // Va acostada en el doblez del papel.
          place.z += seed.y * spread * 0.72;
          place.y += 0.0042 * abs(seed.y) + 0.002 * abs(seed.z);
          size *= smoothstep(0.0, 0.05, age);
        } else {
          float s = min(t / total, 1.0);
          vec3 speed;
          place = flyAt(born.xyz, min(t, total), total, push, speed);
          // Sale angosto y se abre a medida que cae; las más livianas se hamacan.
          float open = mix(0.72, 1.16, s);
          place.xz += offset * open;
          place.y += (1.0 - s) * (0.0042 * abs(seed.y) + 0.002 * abs(seed.z));
          place.xz += vec2(sin(age * 13.0 + trait.y), cos(age * 11.0 + trait.y)) * trait.x * 0.0011 * s;
          angle += min(t, total) * (5.0 + 9.0 * trait.x) * (seed.w < 0.0 ? -1.0 : 1.0);
          if (t < total) streak = speed;
          else {
            // Llega, rueda un poquito por el montoncito y se pierde entre las demás.
            float r = (t - total) / ${f(FALL.rest)};
            float roll = 1.0 - (1.0 - min(r, 1.0)) * (1.0 - min(r, 1.0));
            place.xz += normalize(offset + 1e-5) * 0.0075 * roll * (0.4 + trait.x);
            place.y = ground - 0.0032 * roll + 0.0045 * trait.x * trait.x * 4.0 * r * max(0.0, 1.0 - r * 1.8);
            size *= 1.0 - smoothstep(0.45, 1.0, r);
          }
        }
        vec3 axis = normalize(vec3(sin(trait.y * 3.1), 0.6 * cos(trait.y * 5.3), cos(trait.y * 2.3)) + 1e-4);
        vShade = shadeAt(place.y);`,
      )
      .replace(
        "#include <defaultnormal_vertex>",
        `mat3 turned = mat3(instanceMatrix);
        vec3 transformedNormal = objectNormal / vec3(dot(turned[0], turned[0]), dot(turned[1], turned[1]), dot(turned[2], turned[2]));
        transformedNormal = normalMatrix * tumble(turned * transformedNormal, axis, angle);`,
      )
      .replace(
        "#include <project_vertex>",
        `vec3 bit = tumble(turned * transformed, axis, angle) * size;
        // El ojo ve estirado lo que pasa rápido, como en una foto.
        float pace = length(streak);
        if (pace > 0.001) {
          vec3 way = streak / pace;
          float reach = length(turned[0]) * 0.5;
          bit += way * clamp(dot(bit, way) / reach, -1.0, 1.0) * pace * 0.0026 * size;
        }
        vec4 mvPosition = modelViewMatrix * vec4(place + bit, 1.0);
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShade;")
      .replace("#include <color_fragment>", SHADE);
  };
  material.customProgramCacheKey = () => "falling-leaves";
  return material;
}

/**
 * El cordón: lo que se ve macizo en el medio del chorro. La malla trae solo dónde está cada punto:
 * x = parte del recorrido, de 0 a 1; y = ángulo alrededor. La foto viaja pegada a la yerba, así
 * que se estira sola a medida que cae más rápido.
 */
export function fallingCord(material: MeshStandardMaterial, uniforms: FallUniforms, photo: Texture) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uYerba: { value: photo } });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        ${PATH}
        varying vec2 vCord;
        varying float vDense;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `float total = max(0.02, fallTime(uTrail[0].y - uTo.y, -EXIT.y));
        float age = position.x * (SLIDE + total);
        vec4 born = trailAt(age);
        float t = age - SLIDE;
        vec3 speed = vec3(EXIT, 0.0);
        vec3 place = t < 0.0 ? slideAt(born.xyz, age) : flyAt(born.xyz, t, total, 1.0, speed);
        float s = clamp(t / total, 0.0, 1.0);
        vec3 along = normalize(speed);
        vec3 deep = vec3(-along.y, along.x, 0.0);
        float c = cos(position.y), n = sin(position.y);
        float when = uTime - age;
        // Desparejo como un puñado: engorda y se afina.
        float lumpy = 0.78 + 0.16 * sin(when * 31.0 + position.y * 2.0) + 0.12 * sin(when * 67.0 - position.y * 3.0);
        float flow = sqrt(clamp(born.w, 0.0, 1.0));
        vec2 radii = mix(vec2(0.0072, 0.0025), vec2(0.0082, 0.0056), s) * lumpy * flow;
        vec3 objectNormal = normalize(vec3(0.0, 0.0, 1.0) * c * radii.y + deep * n * radii.x + 1e-6);
        vec3 cordAt = place + vec3(0.0, 0.0, 1.0) * c * radii.x + deep * n * radii.y;
        if (t < 0.0) cordAt.y += 0.0042 * abs(c);
        vCord = vec2(position.y / 6.2831853, when * 10.0);
        vDense = born.w * (1.12 - 0.62 * s * s);
        vShade = shadeAt(place.y);`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = cordAt;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vShade, vDense;
        varying vec2 vCord;
        uniform sampler2D uYerba;`,
      )
      .replace(
        "#include <map_fragment>",
        `// Se deshace en grumos hacia abajo, donde ya van todas sueltas.
        float clump = dot(texture2D(uYerba, vCord * vec2(1.0, 0.35) + 0.31, 2.0).rgb, vec3(1.7));
        if (clump > vDense * 1.15) discard;
        diffuseColor.rgb *= texture2D(uYerba, vCord, 0.6).rgb * 1.12;`,
      )
      .replace("#include <color_fragment>", SHADE);
  };
  material.customProgramCacheKey = () => "falling-cord";
  return material;
}
