import { Color, MeshPhysicalMaterial, type ColorRepresentation, type Side } from "three";

interface ClearOptions {
  color?: ColorRepresentation;
  /** Opacidad de frente; hacia los bordes sube sola. */
  body?: number;
  edge?: number;
  roughness?: number;
  side?: Side;
}

/**
 * Vidrio, agua y hielo. No usa `transmission` (carísimo y no deja ver otros
 * objetos transparentes): es translúcido de frente y refleja en los bordes.
 */
export function clearMaterial({
  color = "#ffffff",
  body = 0.05,
  edge = 0.55,
  roughness = 0.03,
  side,
}: ClearOptions = {}) {
  const material = new MeshPhysicalMaterial({
    color: new Color(color),
    roughness,
    ior: 1.5,
    transparent: true,
    depthWrite: false,
    envMapIntensity: 1.1,
    ...(side !== undefined && { side }),
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
      float rim = pow(1.0 - facing, 2.6);
      float shine = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.333));
      diffuseColor.a = clamp(${body.toFixed(3)} + rim * ${edge.toFixed(3)} + shine * 0.9, 0.0, 1.0);
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => `clear-${body}-${edge}`;
  return material;
}
