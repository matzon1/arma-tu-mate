"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, MeshBasicMaterial, ShaderMaterial,
  Vector2, WebGLRenderTarget, type Object3D,
} from "three";
import { outlined } from "./useSilhouette";

/** Capa donde se dibuja solo lo marcado. */
const LAYER = 5;
/** Grosor de la línea, en píxeles de pantalla: se tiene que notar sin tapar. */
const WIDTH = 1.35;

const fragmentShader = `
uniform sampler2D mask;
uniform vec2 reach;
uniform vec3 color;
uniform float strength;
varying vec2 vUv;
void main() {
  // La silueta agrandada, menos la silueta: queda el contorno de afuera.
  float wide = 0.0;
  for (int i = 0; i < 16; i++) {
    float angle = float(i) * 0.3927;
    vec2 way = vec2(cos(angle), sin(angle)) * reach;
    wide = max(wide, max(texture2D(mask, vUv + way).r, texture2D(mask, vUv + way * 0.55).r));
  }
  float line = wide * (1.0 - texture2D(mask, vUv).r) * strength;
  if (line < 0.01) discard;
  gl_FragColor = vec4(color, line);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Las zonas invisibles que agrandan lo que se puede tocar no cuentan. */
const isDrawn = (object: Object3D) =>
  object instanceof Mesh && (Array.isArray(object.material) || object.material.colorWrite !== false);

/** Contorno claro alrededor de lo que se está por elegir. */
export function Silhouette() {
  const { overlay, target, white } = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { samples: 4 });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const overlay = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: {
          mask: { value: target.texture },
          reach: { value: new Vector2() },
          color: { value: new Color("#fdf1dc").multiplyScalar(1.35) },
          strength: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    overlay.frustumCulled = false;
    overlay.renderOrder = 1000;
    overlay.visible = false;
    return { overlay, target, white: new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }) };
  }, []);
  useEffect(() => () => target.dispose(), [target]);

  useFrame(({ gl, scene, camera, size }, delta) => {
    const { strength, reach } = overlay.material.uniforms;
    const isOn = outlined.size > 0;
    strength.value = MathUtils.damp(strength.value, isOn ? 0.85 : 0, 12, Math.min(delta, 0.1));
    overlay.visible = strength.value > 0.02;
    // Al apagarse se desvanece la última silueta: no hace falta volver a dibujarla.
    if (!isOn) return;

    const { x: width, y: height } = gl.getDrawingBufferSize(new Vector2());
    if (target.width !== width || target.height !== height) target.setSize(width, height);
    reach.value.set(WIDTH / size.width, WIDTH / size.height);

    const drawn: Object3D[] = [];
    for (const object of outlined)
      object.traverseVisible((child) => {
        if (isDrawn(child)) drawn.push(child);
      });
    const before = {
      background: scene.background,
      layers: camera.layers.mask,
      target: gl.getRenderTarget(),
      alpha: gl.getClearAlpha(),
      color: gl.getClearColor(new Color()),
    };
    for (const child of drawn) child.layers.enable(LAYER);
    scene.background = null;
    scene.overrideMaterial = white;
    camera.layers.set(LAYER);
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(before.target);
    gl.setClearColor(before.color, before.alpha);
    camera.layers.mask = before.layers;
    scene.overrideMaterial = null;
    scene.background = before.background;
    for (const child of drawn) child.layers.disable(LAYER);
  });

  return <primitive object={overlay} />;
}
