"use client";

import { useMemo } from "react";
import { MeshPhysicalMaterial, ShaderChunk, type Material } from "three";
import { useDetailed } from "../quality";
import { clearMaterial } from "./clear";

const SHARP = ShaderChunk.transmission_pars_fragment.replace(
  "textureBicubic( transmissionSamplerMap, fragCoord.xy, lod )",
  "textureLod( transmissionSamplerMap, fragCoord.xy, 0.0 )",
);

/**
 * Vidrio de vasos y jarras. Con refracción solo deja ver objetos opacos, por eso
 * la yerba y el jugo lo son; el hielo (translúcido) se dibuja después, encima.
 */
export function useGlass(): Material {
  const detailed = useDetailed();
  return useMemo(() => {
    if (!detailed) return clearMaterial({ body: 0.07, edge: 0.6 });
    const glass = new MeshPhysicalMaterial({
      transmission: 1,
      // Pared fina y limpia: apenas desvía lo que hay atrás y no lo empaña.
      thickness: 0.004,
      ior: 1.5,
      roughness: 0,
      specularIntensity: 1,
      attenuationColor: "#e3f1ec",
      attenuationDistance: 0.12,
      depthWrite: false,
    });
    // De fábrica, three mira lo de atrás con un filtro que lo desenfoca aunque el vidrio sea liso.
    glass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <transmission_pars_fragment>", SHARP);
    };
    glass.customProgramCacheKey = () => "vidrio-nitido";
    return glass;
  }, [detailed]);
}
