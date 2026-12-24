import { Color, type MeshPhysicalMaterial } from "three";
import type { usePhoto } from "./yerba";

type Photo = ReturnType<typeof usePhoto>;

/** Metros que cubre la foto de las burbujitas. */
const TILE = 0.021;

/**
 * Suma espumita a la superficie del mate. Atributo `froth`: cuánta hay en cada punto, de 0 a 1.
 * Cada burbuja de la foto trae su turno (canal azul del relieve) y aparece entera cuando le toca:
 * así la espuma termina en burbujas sueltas y no en un degradé.
 */
export function frothy(material: MeshPhysicalMaterial, bubbles: Photo) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uFroth: { value: bubbles.map },
      uFrothRelief: { value: bubbles.normalMap },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float froth;\nvarying float vFroth;\nvarying vec2 vFrothUv;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvFroth = froth;\nvFrothUv = position.xz / ${TILE.toFixed(4)};`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vFroth;
        varying vec2 vFrothUv;
        uniform sampler2D uFroth, uFrothRelief;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 frothRelief = texture2D(uFrothRelief, vFrothUv).xyz;
        float frothHere = smoothstep(frothRelief.z - 0.03, frothRelief.z + 0.05, vFroth) * step(0.01, vFroth);
        vec3 frothColor = texture2D(uFroth, vFrothUv).rgb;
        // De las grandes se ve el borde: adentro queda el agua a la vista.
        float body = smoothstep(0.16, 0.52, frothColor.g);
        // Es té batido: tira al verde, y donde es finita deja pasar el color de abajo.
        float thick = smoothstep(0.15, 0.95, vFroth);
        frothColor *= mix(vec3(0.74, 0.76, 0.40), vec3(1.0, 0.99, 0.74), thick);
        diffuseColor.rgb = mix(diffuseColor.rgb, frothColor, frothHere * mix(0.3, mix(0.72, 0.95, thick), body));`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, frothHere);",
      )
      .replace(
        "#include <normal_fragment_maps>",
        `vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        mapN.xy *= normalScale;
        vec2 dome = frothRelief.xy * 2.0 - 1.0;
        mapN = mix(mapN, vec3(dome * 0.75, sqrt(max(0.05, 1.0 - dot(dome, dome)))), frothHere);
        normal = normalize(tbn * mapN);`,
      );
  };
  material.customProgramCacheKey = () => "frothy";
  return material;
}

/** Burbuja suelta: casi invisible de frente y clara en el borde, como las de jabón. */
export function bubbly(material: MeshPhysicalMaterial, rim: Color) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rim };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <opaque_fragment>",
        `float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
        outgoingLight += uRim * edge;
        diffuseColor.a = clamp(diffuseColor.a + edge * 0.6 + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.5)), 0.0, 0.92);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "bubbly";
  return material;
}
