"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, MathUtils, ShaderMaterial, Vector3, type Mesh } from "three";
import { FULL_FLOW } from "@/game/flow";
import { useGame } from "@/game/store";
import { isAtTable } from "@/game/types";
import { anchors } from "../layout";

/** Hilos de vapor: ruido que sube y se enrosca sobre un plano que mira a la cámara. */
const VERTEX = /* glsl */ `
uniform vec2 size;
uniform float time;
uniform float seed;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.45));
  vec3 right = normalize(cross(up, cameraPosition - foot));
  float sway = sin(uv.y * 3.4 - time * 0.9 + seed) + 0.5 * sin(uv.y * 6.1 - time * 1.5 + seed * 2.0);
  vec3 place = foot + right * ((uv.x - 0.5) * size.x + sway * 0.10 * size.x * uv.y) + up * uv.y * size.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform vec2 size;
uniform float time;
uniform float seed;
uniform float strength;
uniform vec3 tint;
varying vec2 vUv;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.28 + noise(p * 4.1 + 3.7) * 0.17;
}
void main() {
  float rise = vUv.y;
  vec2 p = vec2((vUv.x - 0.5) * size.x, rise * size.y) / 0.034 + seed * 13.7;
  float speed = time * 1.55;
  vec2 bend = vec2(cloud(p * 0.55 + vec2(0.0, -speed * 0.5)), cloud(p * 0.55 + vec2(5.2, -speed * 0.42))) - 0.5;
  p += bend * (0.8 + 2.6 * rise);
  float veil = cloud(vec2(p.x * 1.15, p.y * 0.62 - speed));
  float thread = 1.0 - abs(2.0 * cloud(vec2(p.x * 0.9 + 3.0, p.y * 0.42 - speed * 0.8)) - 1.0);
  float smoke = smoothstep(0.32, 0.8, veil) * 0.75 + smoothstep(0.80, 1.0, thread) * 0.55;
  float reach = mix(0.16, 0.92, pow(rise, 0.75));
  float across = abs(vUv.x - 0.5) * 2.0 / reach;
  float mask = exp(-across * across * 2.6) * smoothstep(1.0, 0.75, abs(vUv.x - 0.5) * 2.0);
  mask *= smoothstep(0.0, 0.26, rise) * pow(1.0 - rise, 1.1) * 1.15;
  gl_FragColor = vec4(tint, clamp(smoke * mask * strength, 0.0, 0.85));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface WispProps {
  at: Vector3;
  /** Ancho y alto, en metros. */
  size: readonly [number, number];
  /** De 0 a 1, según lo que esté pasando en la mesa. */
  read: () => number;
  seed: number;
  tint?: Vector3;
}

const VAPOR = new Vector3(1.9, 1.94, 2);
/** Polvo de yerba, del mismo verde que la molienda. */
const POWDER = new Vector3(0.42, 0.44, 0.23);

function Wisp({ at, size, read, seed, tint = VAPOR }: WispProps) {
  const mesh = useRef<Mesh>(null);
  const shown = useRef(0);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          size: { value: size },
          time: { value: 0 },
          seed: { value: seed },
          strength: { value: 0 },
          tint: { value: tint },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [size, seed, tint],
  );
  useFrame(({ clock }, delta) => {
    if (!mesh.current) return;
    const target = read();
    // Aparece rápido y se disipa despacio.
    shown.current = MathUtils.damp(shown.current, target, target > shown.current ? 2.6 : 0.9, Math.min(delta, 0.1));
    mesh.current.visible = shown.current > 0.01;
    if (!mesh.current.visible) return;
    mesh.current.position.copy(at);
    material.uniforms.time.value = clock.elapsedTime + seed * 10;
    material.uniforms.strength.value = shown.current;
  });
  return (
    <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={9}>
      <planeGeometry args={[1, 1, 1, 14]} />
    </mesh>
  );
}

const game = () => useGame.getState();
const isHot = () => isAtTable(game().station) && game().session.preparation === "cebado";
/**
 * 0 con el agua tibia, 1 a 90 °C. No sube parejo: a 50 °C es un hilito que apenas se ve,
 * y lo más fuerte llega en los últimos grados.
 */
const heat = () => MathUtils.clamp((game().session.waterTemperature - 42) / 48, 0, 1) ** 1.5;
const isPouring = (action: "cebar" | "pasarAlTermo") => game().held?.action === action && game().flow > 0;

const kettle = () => {
  const { phase } = game().session;
  if (!isHot() || (phase !== "calentar" && phase !== "termo")) return 0;
  // Al volcarla, el vapor sale con el agua: en el pico queda un hilito y se ve el chorro.
  return heat() * (isPouring("pasarAlTermo") ? 0.1 : 0.95);
};
const thermos = () => {
  if (!isHot() || game().session.phase !== "termo") return 0;
  if (isPouring("pasarAlTermo")) return heat() * 0.5;
  return game().session.reservoir > 0 ? heat() * 0.55 : 0;
};
const mate = () => {
  const { session } = game();
  if (!isHot() || session.phase !== "cebar") return 0;
  // El agua del mate no hierve: es un velito que se nota recién al cebar.
  if (isPouring("cebar")) return heat() * 0.3;
  return session.liquid > 0 ? heat() * (0.1 + 0.14 * Math.min(session.liquid, 1)) : 0;
};

/** Al caer, la yerba levanta un polvillo que apenas se ve. */
const powder = () => {
  const { held, flow, station, session } = game();
  if (station !== "mesa" || held?.action !== "echarYerba") return 0;
  return 0.16 * (flow / FULL_FLOW) * Math.min(1, session.yerba * 5);
};

const TALL = [0.17, 0.3] as const;
const MEDIUM = [0.13, 0.24] as const;
const LOW = [0.1, 0.17] as const;
const CLOUD = [0.13, 0.12] as const;

/** Vapor donde hay agua caliente, y el polvillo de la yerba al caer. */
export const Steam = () => (
  <>
    <Wisp at={anchors.kettleSpout} size={TALL} read={kettle} seed={0.13} />
    <Wisp at={anchors.kettleSpout} size={MEDIUM} read={kettle} seed={0.57} />
    <Wisp at={anchors.thermosMouth} size={TALL} read={thermos} seed={0.31} />
    <Wisp at={anchors.thermosMouth} size={MEDIUM} read={thermos} seed={0.83} />
    <Wisp at={anchors.mateTop} size={LOW} read={mate} seed={0.44} />
    <Wisp at={anchors.pileTop} size={CLOUD} read={powder} seed={0.27} tint={POWDER} />
  </>
);
